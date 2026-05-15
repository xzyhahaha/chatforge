"use client";

import { CheckCircledIcon, Cross2Icon, ExclamationTriangleIcon, InfoCircledIcon } from "@radix-ui/react-icons";
import { clsx } from "clsx";

type ToastProps = {
  message: string;
  variant?: "error" | "success" | "info";
  onClose?: () => void;
  className?: string;
};

export function Toast({ message, variant = "info", onClose, className }: ToastProps) {
  if (!message) return null;

  const Icon = variant === "error" ? ExclamationTriangleIcon : variant === "success" ? CheckCircledIcon : InfoCircledIcon;

  return (
    <div
      className={clsx(
        "pointer-events-auto flex w-full max-w-xl items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-[0_18px_45px_-28px_rgba(24,24,27,0.75)] backdrop-blur-xl",
        variant === "error" &&
          "border-red-200 bg-red-50/95 text-red-800 dark:border-red-400/20 dark:bg-red-950/75 dark:text-red-100",
        variant === "success" &&
          "border-emerald-200 bg-emerald-50/95 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-950/75 dark:text-emerald-100",
        variant === "info" &&
          "border-zinc-200 bg-white/95 text-zinc-700 dark:border-white/10 dark:bg-zinc-900/85 dark:text-zinc-200",
        className
      )}
      role={variant === "error" ? "alert" : "status"}
    >
      <Icon className="mt-0.5 shrink-0" />
      <span className="min-w-0 flex-1 leading-5">{message}</span>
      {onClose ? (
        <button
          className="rounded-lg p-1 text-current opacity-65 transition hover:bg-current/10 hover:opacity-100"
          aria-label="关闭提示"
          onClick={onClose}
          type="button"
        >
          <Cross2Icon />
        </button>
      ) : null}
    </div>
  );
}
