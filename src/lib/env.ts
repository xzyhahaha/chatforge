export const AUTH_COOKIE_NAME = "chatforge_session";

export function getJwtSecret() {
  return process.env.JWT_SECRET?.trim() ?? "";
}

export function getChatModel() {
  return process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
}

export function getImageModel() {
  return process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-1.5";
}

export function getAiProviderApiKey() {
  return process.env.SUB2API_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || "";
}

export function getAiProviderBaseUrl() {
  const raw = process.env.SUB2API_BASE_URL?.trim();
  if (!raw) return undefined;

  const normalized = raw.replace(/\/+$/, "");
  return /\/v\d+(?:\/.*)?$/i.test(normalized) ? normalized : `${normalized}/v1`;
}

export type ChatEndpointMode = "auto" | "responses" | "chat_completions";

export function getChatEndpointMode(): ChatEndpointMode {
  const value = process.env.OPENAI_CHAT_ENDPOINT?.trim().toLowerCase();
  if (value === "responses" || value === "chat_completions") return value;
  return "auto";
}

export function hasAiProviderApiKey() {
  return Boolean(getAiProviderApiKey());
}

function parseModelList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueValues(values: string[]) {
  return Array.from(new Set(values));
}

function parseEmailList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function getAdminEmails() {
  return uniqueValues([...parseEmailList(process.env.ADMIN_EMAILS), ...parseEmailList(process.env.ADMIN_EMAIL)]);
}

export function isAdminEmail(email: string) {
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export function getChatModels() {
  return uniqueValues([getChatModel(), ...parseModelList(process.env.OPENAI_CHAT_MODELS)]);
}

export function getImageModels() {
  return uniqueValues([
    getImageModel(),
    ...parseModelList(process.env.OPENAI_IMAGE_MODELS),
    "gpt-image-1.5",
    "gpt-image-1",
    "gpt-image-1-mini"
  ]);
}

export function getOpenAITimeout() {
  const value = Number(process.env.OPENAI_TIMEOUT_MS ?? 60000);
  return Number.isFinite(value) && value > 0 ? value : 60000;
}

export function getRateLimitConfig() {
  const perMinute = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 10);
  const perDay = Number(process.env.RATE_LIMIT_PER_DAY ?? 200);

  return {
    perMinute: Number.isFinite(perMinute) && perMinute > 0 ? perMinute : 10,
    perDay: Number.isFinite(perDay) && perDay > 0 ? perDay : 200
  };
}
