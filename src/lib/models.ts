import { getChatModels, getImageModels } from "@/lib/env";
import { getOpenAIClient } from "@/lib/openai";

type ModelCatalog = {
  chatModels: string[];
  imageModels: string[];
};

const MODEL_CACHE_TTL_MS = 5 * 60 * 1000;
const IMAGE_API_MODELS = new Set(["gpt-image-1.5", "gpt-image-1", "gpt-image-1-mini", "dall-e-2", "dall-e-3"]);
const EXCLUDED_CHAT_MODEL_TOKENS = [
  "audio",
  "realtime",
  "transcribe",
  "tts",
  "image",
  "embedding",
  "moderation",
  "search",
  "sora",
  "whisper",
  "computer-use",
  "deep-research",
  "babbage",
  "davinci"
];

let cachedCatalog: { expiresAt: number; value: ModelCatalog } | null = null;
let inflightCatalog: Promise<ModelCatalog> | null = null;

function uniqueModels(models: string[]) {
  return Array.from(new Set(models.filter(Boolean)));
}

function sortModels(models: string[]) {
  return [...models].sort((left, right) => left.localeCompare(right, "en"));
}

function isChatModel(modelId: string) {
  const normalized = modelId.toLowerCase();
  if (EXCLUDED_CHAT_MODEL_TOKENS.some((token) => normalized.includes(token))) return false;

  return (
    normalized.startsWith("gpt-") ||
    normalized.startsWith("chatgpt-") ||
    /^o[134](?:-|$)/.test(normalized)
  );
}

function isImageModel(modelId: string) {
  return IMAGE_API_MODELS.has(modelId.toLowerCase());
}

function mergeCatalog(discoveredIds: string[]): ModelCatalog {
  const chatModels = uniqueModels([...getChatModels(), ...discoveredIds.filter(isChatModel)]);
  const imageModels = uniqueModels([...getImageModels(), ...discoveredIds.filter(isImageModel)]);

  return {
    chatModels: sortModels(chatModels),
    imageModels: sortModels(imageModels)
  };
}

async function loadRemoteCatalog(): Promise<ModelCatalog> {
  try {
    const client = getOpenAIClient();
    const models = await client.models.list();
    return mergeCatalog(models.data.map((model) => model.id));
  } catch (error) {
    console.error("Failed to refresh OpenAI model catalog.", error);
    return mergeCatalog([]);
  }
}

export async function getModelCatalog(): Promise<ModelCatalog> {
  const now = Date.now();
  if (cachedCatalog && cachedCatalog.expiresAt > now) {
    return cachedCatalog.value;
  }

  if (!inflightCatalog) {
    inflightCatalog = loadRemoteCatalog()
      .then((value) => {
        cachedCatalog = {
          expiresAt: Date.now() + MODEL_CACHE_TTL_MS,
          value
        };
        return value;
      })
      .finally(() => {
        inflightCatalog = null;
      });
  }

  return inflightCatalog;
}
