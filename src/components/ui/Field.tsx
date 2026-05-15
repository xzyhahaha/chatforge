"use client";

import {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes
} from "react";
import { clsx } from "clsx";

const controlClass =
  "w-full rounded-xl border border-zinc-200 bg-white/90 px-3 text-sm text-zinc-950 outline-none transition-[background,border-color,box-shadow] duration-200 placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-white/8 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={clsx("text-sm font-medium text-zinc-800 dark:text-zinc-200", className)} {...props} />;
}

export function HelperText({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={clsx("text-xs leading-5 text-zinc-500 dark:text-zinc-400", className)}>{children}</p>;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx(controlClass, "h-11", className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={clsx(controlClass, "h-11 cursor-pointer pr-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx(controlClass, "min-h-28 resize-none py-3 leading-6", className)} {...props} />;
}

export function Field({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("grid gap-2", className)}>{children}</div>;
}
