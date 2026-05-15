"use client";

import { AvatarIcon, ChatBubbleIcon } from "@radix-ui/react-icons";
import { clsx } from "clsx";
import { MarkdownMessage } from "@/components/chat/MarkdownMessage";
import type { Message } from "@/types/domain";

function TypingIndicator() {
  return (
    <div className="flex h-7 items-center gap-1.5">
      <span className="typing-dot h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
      <span className="typing-dot h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
      <span className="typing-dot h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
    </div>
  );
}

export function ChatMessage({ message, streaming }: { message: Message; streaming?: boolean }) {
  const isUser = message.role === "user";

  return (
    <article
      className={clsx(
        "animate-fade-in-up flex gap-2 sm:gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser ? (
        <div className="mt-7 hidden h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-zinc-700 shadow-[0_12px_30px_-24px_rgba(24,24,27,0.65)] dark:border-white/10 dark:bg-white/8 dark:text-zinc-200 sm:flex">
          <ChatBubbleIcon />
        </div>
      ) : null}

      <div className={clsx("grid max-w-[min(760px,100%)] gap-2 sm:max-w-[min(760px,88%)]", isUser ? "justify-items-end" : "justify-items-start")}>
        <div className="px-1 text-xs font-medium text-zinc-500 dark:text-zinc-500">
          {isUser ? "你" : "ChatForge"}
          {message.model ? <span className="ml-2 text-zinc-400 dark:text-zinc-600">{message.model}</span> : null}
        </div>
        <div
          className={clsx(
            "max-w-full rounded-2xl px-3.5 py-3 text-sm leading-7 shadow-[0_14px_35px_-30px_rgba(24,24,27,0.7)] sm:px-4",
            isUser
              ? "rounded-tr-md bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
              : "rounded-tl-md border border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-white/8 dark:text-zinc-100"
          )}
        >
          {isUser ? (
            <div className="whitespace-pre-wrap">{message.content}</div>
          ) : message.content ? (
            <div className="markdown">
              <MarkdownMessage content={message.content} />
            </div>
          ) : streaming ? (
            <TypingIndicator />
          ) : null}
        </div>
      </div>

      {isUser ? (
        <div className="mt-7 hidden h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 sm:flex">
          <AvatarIcon />
        </div>
      ) : null}
    </article>
  );
}
