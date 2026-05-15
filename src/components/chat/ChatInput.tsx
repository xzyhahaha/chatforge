"use client";

import Link from "next/link";
import { FormEvent, KeyboardEvent, useEffect, useRef } from "react";
import { ImageIcon, PaperPlaneIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/Button";

type ChatInputProps = {
  value: string;
  sending: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ChatInput({ value, sending, onChange, onSubmit }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [value]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form className="border-t border-zinc-200/80 bg-zinc-100 px-3 pb-3 pt-2.5 dark:border-white/10 dark:bg-zinc-950 md:px-6 md:pb-6 md:pt-3" onSubmit={onSubmit}>
      <div className="w-full">
        <div className="rounded-[20px] border border-zinc-200 bg-white/94 p-1.5 shadow-[0_24px_70px_-45px_rgba(24,24,27,0.75)] transition focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10 dark:border-white/10 dark:bg-zinc-900/92 md:rounded-[22px] md:p-2">
          <div className="flex items-end gap-2">
            <Link
              href="/images"
              className="mb-1 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-950 active:scale-[0.98] dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              aria-label="打开图片生成"
              title="打开图片生成"
            >
              <ImageIcon />
            </Link>
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="说出你想画什么，或直接提问..."
              className="max-h-[160px] min-h-12 flex-1 resize-none bg-transparent px-1 py-3.5 text-sm leading-6 text-zinc-950 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500 md:max-h-[180px] md:min-h-14 md:py-4"
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || !value.trim()}
              className="mb-1 rounded-2xl"
              aria-label={sending ? "生成中" : "发送消息"}
            >
              <PaperPlaneIcon />
            </Button>
          </div>
          <div className="flex items-center justify-between gap-3 px-3 pb-1 pt-1 text-xs text-zinc-500 dark:text-zinc-500">
            <span>Enter 发送，Shift + Enter 换行</span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <ImageIcon />
              图片需求可去图片页生成
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}
