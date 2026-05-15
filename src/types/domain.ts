export type User = {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    messages: number;
  };
};

export type Message = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  model: string | null;
  createdAt: string;
};

export type ImageGeneration = {
  id: string;
  userId: string;
  prompt: string;
  imageUrl: string;
  model: string;
  size: string;
  createdAt: string;
};

export type ShareLink = {
  id: string;
  tokenPrefix: string;
  label: string | null;
  createdAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  useCount: number;
  shareUrl?: string;
  token?: string;
};

export type AppConfig = {
  chatModel: string;
  chatModels: string[];
  chatEndpoint: "auto" | "responses" | "chat_completions";
  imageModel: string;
  imageModels: string[];
  hasOpenAIKey: boolean;
  rateLimit: {
    perMinute: number;
    perDay: number;
  };
};
