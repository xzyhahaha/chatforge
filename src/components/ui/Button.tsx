"use client";

import { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "soft";
  size?: "sm" | "md" | "lg" | "icon";
  children: ReactNode;
};

export function Button({ className, variant = "primary", size = "md", children, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm font-medium outline-none transition-[background,border-color,color,box-shadow,transform] duration-200 ease-out",
        "focus-visible:ring-4 focus-visible:ring-emerald-500/15 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
        variant === "primary" &&
          "border-zinc-950 bg-zinc-950 text-white shadow-[0_14px_30px_-18px_rgba(24,24,27,0.75)] hover:bg-zinc-800 dark:border-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200",
        variant === "secondary" &&
          "border-zinc-200 bg-white text-zinc-900 shadow-[0_12px_30px_-24px_rgba(24,24,27,0.55)] hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/8 dark:text-zinc-100 dark:hover:bg-white/12",
        variant === "soft" &&
          "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300 hover:bg-emerald-100 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200 dark:hover:bg-emerald-400/15",
        variant === "ghost" &&
          "border-transparent bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100",
        variant === "danger" &&
          "border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200 dark:hover:bg-red-400/15",
        size === "sm" && "h-8 px-3",
        size === "md" && "h-10 px-4",
        size === "lg" && "h-12 px-5",
        size === "icon" && "h-10 w-10 p-0",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
