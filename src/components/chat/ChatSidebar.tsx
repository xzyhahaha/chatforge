"use client";

import { useState } from "react";
import {
  ChatBubbleIcon,
  CheckIcon,
  Cross2Icon,
  Pencil1Icon,
  PlusIcon,
  TrashIcon
} from "@radix-ui/react-icons";
import { clsx } from "clsx";
import { Button } from "@/components/ui/Button";
import type { Conversation } from "@/types/domain";

type ChatSidebarProps = {
  conversations: Conversation[];
  activeId: string | null;
  loading: boolean;
  onCreate: () => void;
  onSelect: (conversationId: string) => void;
  onRename: (conversation: Conversation, title: string) => void;
  onDelete: (conversationId: string) => void;
};

export function ChatSidebar({
  conversations,
  activeId,
  loading,
  onCreate,
  onSelect,
  onRename,
  onDelete
}: ChatSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function startEditing(conversation: Conversation) {
    setEditingId(conversation.id);
    setDraft(conversation.title);
    setConfirmDeleteId(null);
  }

  function submitRename(conversation: Conversation) {
    const title = draft.trim();
    if (!title) return;
    onRename(conversation, title);
    setEditingId(null);
    setDraft("");
  }

  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-zinc-200/80 bg-zinc-50/84 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/45">
      <div className="p-4">
        <Button variant="primary" className="w-full justify-between rounded-2xl" onClick={onCreate}>
          <span className="inline-flex items-center gap-2">
            <PlusIcon />
            新建会话
          </span>
          <span className="text-xs opacity-65">{conversations.length}</span>
        </Button>
      </div>

      <div className="px-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">会话</div>
            <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-500">{conversations.length} 个记录</div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-zinc-500 shadow-[0_12px_30px_-26px_rgba(24,24,27,0.65)] dark:bg-white/8 dark:text-zinc-400">
            <ChatBubbleIcon />
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {loading ? (
          <div className="grid gap-2 p-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-2xl bg-zinc-200/80 dark:bg-white/8" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="mx-2 rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-4 text-sm leading-6 text-zinc-500 dark:border-white/10 dark:bg-white/6 dark:text-zinc-400">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
              <ChatBubbleIcon />
            </div>
            暂无会话，发送第一条消息开始聊天。
          </div>
        ) : (
          <div className="grid gap-1.5">
            {conversations.map((conversation) => {
              const active = conversation.id === activeId;
              const editing = editingId === conversation.id;
              const confirming = confirmDeleteId === conversation.id;

              return (
                <div
                  key={conversation.id}
                  className={clsx(
                    "group rounded-2xl border p-2 transition-[background,border-color,box-shadow]",
                    active
                      ? "border-zinc-200 bg-white shadow-[0_14px_35px_-30px_rgba(24,24,27,0.7)] dark:border-white/10 dark:bg-white/10"
                      : "border-transparent hover:bg-white/78 dark:hover:bg-white/7"
                  )}
                >
                  {editing ? (
                    <div className="grid gap-2">
                      <input
                        className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") submitRename(conversation);
                          if (event.key === "Escape") setEditingId(null);
                        }}
                        autoFocus
                      />
                      <div className="flex gap-1">
                        <Button size="sm" variant="soft" onClick={() => submitRename(conversation)}>
                          <CheckIcon />
                          保存
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                          <Cross2Icon />
                          取消
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-[1fr_auto] items-start gap-2">
                        <button
                          className="min-w-0 cursor-pointer rounded-xl px-2 py-1.5 text-left transition hover:bg-zinc-100/70 dark:hover:bg-white/8"
                          onClick={() => onSelect(conversation.id)}
                          type="button"
                        >
                          <div className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{conversation.title}</div>
                          <div className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                            {new Date(conversation.updatedAt).toLocaleString()}
                          </div>
                        </button>
                        <div className="flex opacity-100 md:opacity-0 md:transition md:group-hover:opacity-100">
                          <button
                            className="cursor-pointer rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                            aria-label="修改标题"
                            onClick={() => startEditing(conversation)}
                            type="button"
                          >
                            <Pencil1Icon />
                          </button>
                          <button
                            className="cursor-pointer rounded-lg p-1.5 text-zinc-500 transition hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-400/10 dark:hover:text-red-200"
                            aria-label="删除会话"
                            onClick={() => {
                              setConfirmDeleteId(conversation.id);
                              setEditingId(null);
                            }}
                            type="button"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </div>
                      {confirming ? (
                        <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2 text-xs text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200">
                          <div className="mb-2">确认删除这个会话？</div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="danger" onClick={() => onDelete(conversation.id)}>
                              删除
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                              取消
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
