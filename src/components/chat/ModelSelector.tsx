"use client";

import { ChevronDownIcon } from "@radix-ui/react-icons";

type ModelSelectorProps = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
};

export function ModelSelector({ value, options, onChange }: ModelSelectorProps) {
  return (
    <label className="relative block">
      <span className="sr-only">选择对话模型</span>
      <select
        className="h-10 max-w-[132px] cursor-pointer appearance-none truncate rounded-xl border border-zinc-200 bg-white/90 px-3 pr-8 text-sm font-medium text-zinc-800 outline-none transition hover:border-zinc-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-white/8 dark:text-zinc-100 dark:hover:bg-white/12 sm:max-w-[190px] sm:pr-9"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="选择对话模型"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" />
    </label>
  );
}
