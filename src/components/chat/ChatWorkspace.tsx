"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Cross2Icon, HamburgerMenuIcon } from "@radix-ui/react-icons";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { EmptyState } from "@/components/chat/EmptyState";
import { ModelSelector } from "@/components/chat/ModelSelector";
import { Button } from "@/components/ui/Button";
import { readClientShareToken } from "@/lib/share-token-client";
import type { AppConfig, Conversation, Message } from "@/types/domain";

type StreamEvent = {
  event: string;
  data: Record<string, unknown>;
};

const localId = () => `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function parseSseBlock(block: string): StreamEvent | null {
  const eventLine = block.split("\n").find((line) => line.startsWith("event:"));
  const dataLine = block.split("\n").find((line) => line.startsWith("data:"));
  if (!eventLine || !dataLine) return null;

  try {
    return {
      event: eventLine.replace("event:", "").trim(),
      data: JSON.parse(dataLine.replace("data:", "").trim())
    };
  } catch {
    return null;
  }
}

export function ChatWorkspace() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [model, setModel] = useState("gpt-4.1-mini");
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [shareToken, setShareToken] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const modelOptions = useMemo(() => {
    const options = config?.chatModels?.length
      ? config.chatModels
      : [config?.chatModel, model].filter((item): item is string => Boolean(item));
    return Array.from(new Set(options));
  }, [config?.chatModel, config?.chatModels, model]);

  async function loadConfig() {
    const response = await fetch("/api/config");
    if (!response.ok) return;
    const data = await response.json();
    setConfig(data);
    setModel(data.chatModel);
  }

  async function loadViewer() {
    const response = await fetch("/api/auth/me");
    const data = await response.json().catch(() => ({}));
    setIsAuthenticated(Boolean(data.user));
  }

  async function loadConversations(preferredId?: string) {
    setLoadingConversations(true);
    try {
      const response = await fetch("/api/conversations");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "会话列表加载失败。");

      setConversations(data.conversations);
      const nextId = preferredId ?? activeId ?? data.conversations[0]?.id ?? null;
      setActiveId(nextId);
      if (nextId) await loadMessages(nextId);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "会话列表加载失败。");
    } finally {
      setLoadingConversations(false);
    }
  }

  async function loadMessages(conversationId: string) {
    setLoadingMessages(true);
    setError("");
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "消息加载失败。");
      setMessages(data.messages);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "消息加载失败。");
    } finally {
      setLoadingMessages(false);
    }
  }

  useEffect(() => {
    setShareToken(readClientShareToken());
    void loadViewer();
    void loadConfig();
    void loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function createConversation() {
    setError("");
    if (!isAuthenticated) {
      setMessages([]);
      setActiveId(null);
      setSidebarOpen(false);
      return;
    }
    const response = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "新的对话" })
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "新建会话失败。");
      return;
    }

    setMessages([]);
    setActiveId(data.conversation.id);
    setSidebarOpen(false);
    await loadConversations(data.conversation.id);
  }

  async function renameConversation(conversation: Conversation, title: string) {
    const response = await fetch(`/api/conversations/${conversation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.error || "修改标题失败。");
      return;
    }
    await loadConversations(conversation.id);
  }

  async function deleteConversation(conversationId: string) {
    const response = await fetch(`/api/conversations/${conversationId}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.error || "删除会话失败。");
      return;
    }

    const remaining = conversations.filter((item) => item.id !== conversationId);
    setConversations(remaining);
    const nextId = remaining[0]?.id ?? null;
    setActiveId(nextId);
    setMessages([]);
    if (nextId) await loadMessages(nextId);
  }

  function updateAssistantMessage(messageId: string, delta: string) {
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId ? { ...message, content: `${message.content}${delta}` } : message
      )
    );
  }

  async function submitMessage(event?: FormEvent<HTMLFormElement>, pickedText?: string) {
    event?.preventDefault();
    const content = (pickedText ?? input).trim();
    if (!content || sending) return;

    const assistantId = localId();
    const userMessage: Message = {
      id: localId(),
      conversationId: activeId ?? "pending",
      role: "user",
      content,
      model,
      createdAt: new Date().toISOString()
    };
    const assistantMessage: Message = {
      id: assistantId,
      conversationId: activeId ?? "pending",
      role: "assistant",
      content: "",
      model,
      createdAt: new Date().toISOString()
    };

    setMessages((current) => [...current, userMessage, assistantMessage]);
    setInput("");
    setSending(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId,
          message: content,
          model,
          ...(shareToken ? { shareToken } : {})
        })
      });

      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "消息发送失败，请稍后重试。");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamedConversationId = activeId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
          const parsed = parseSseBlock(block);
          if (!parsed) continue;

          if (parsed.event === "meta" && typeof parsed.data.conversationId === "string") {
            streamedConversationId = parsed.data.conversationId;
            setActiveId(streamedConversationId);
          }

          if (parsed.event === "delta" && typeof parsed.data.delta === "string") {
            updateAssistantMessage(assistantId, parsed.data.delta);
          }

          if (parsed.event === "error" && typeof parsed.data.error === "string") {
            throw new Error(parsed.data.error);
          }
        }
      }

      if (streamedConversationId) await loadConversations(streamedConversationId);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "消息发送失败，请稍后重试。");
      setMessages((current) => current.filter((message) => message.id !== assistantId));
    } finally {
      setSending(false);
    }
  }

  const sidebar = (
    <ChatSidebar
      conversations={conversations}
      activeId={activeId}
      loading={loadingConversations}
      onCreate={createConversation}
      onSelect={(conversationId) => {
        setActiveId(conversationId);
        setSidebarOpen(false);
        void loadMessages(conversationId);
      }}
      onRename={renameConversation}
      onDelete={deleteConversation}
    />
  );

  return (
    <main className="flex h-[calc(100dvh_-_136px)] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-950 md:h-[calc(100dvh_-_56px)]">
      <div className="hidden min-h-0 w-[300px] shrink-0 md:block">{sidebar}</div>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-sm md:hidden" onClick={() => setSidebarOpen(false)}>
          <div className="h-full w-[86vw] max-w-sm" onClick={(event) => event.stopPropagation()}>
            {sidebar}
          </div>
        </div>
      ) : null}

      <section className="flex min-w-0 flex-1 flex-col bg-zinc-100 dark:bg-zinc-950">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/74 px-3 py-2.5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/50 md:px-4 md:py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button size="icon" variant="ghost" className="md:hidden" onClick={() => setSidebarOpen(true)}>
              <HamburgerMenuIcon />
            </Button>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                {conversations.find((item) => item.id === activeId)?.title || "新的对话"}
              </div>
              <div className="hidden text-xs text-zinc-500 dark:text-zinc-500 sm:block">Markdown、代码高亮、流式输出</div>
            </div>
          </div>
          <ModelSelector value={model} options={modelOptions} onChange={setModel} />
        </div>

        {error ? (
          <div className="mx-4 mt-3 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200">
            <span>{error}</span>
            <button aria-label="关闭错误" onClick={() => setError("")} type="button">
              <Cross2Icon />
            </button>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-8 md:py-5">
          {loadingMessages ? (
            <div className="grid w-full gap-4">
              <div className="h-24 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-white/8" />
              <div className="h-32 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-white/8" />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState onPick={(value) => void submitMessage(undefined, value)} />
          ) : (
            <div className="grid w-full gap-5">
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} streaming={sending && !message.content} />
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <ChatInput value={input} sending={sending} onChange={setInput} onSubmit={(event) => void submitMessage(event)} />
      </section>
    </main>
  );
}
