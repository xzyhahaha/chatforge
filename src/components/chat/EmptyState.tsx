"use client";

import { CodeIcon, ImageIcon, LightningBoltIcon, QuestionMarkCircledIcon } from "@radix-ui/react-icons";
import { OceanPickPromo } from "@/components/layout/OceanPickPromo";

const examples = [
  { icon: ImageIcon, text: "帮我把这个想法整理成画图提示词" },
  { icon: LightningBoltIcon, text: "生成一张适合做头像的可爱插画" },
  { icon: CodeIcon, text: "帮我写一段朋友圈配图文案" },
  { icon: QuestionMarkCircledIcon, text: "帮我想 5 个商品海报创意" }
];

export function EmptyState({ onPick }: { onPick: (value: string) => void }) {
  return (
    <div className="flex min-h-full w-full flex-col justify-center px-1 py-6 sm:py-10">
      <div className="max-w-2xl">
        <div className="mb-4 inline-flex h-9 items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-medium text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200 sm:mb-5 sm:h-10">
          <LightningBoltIcon />
          日常 AI 助手
        </div>
        <h1 className="max-w-[11ch] text-balance text-3xl font-semibold leading-tight text-zinc-950 dark:text-zinc-50 sm:max-w-none sm:text-4xl md:text-5xl">
          想做图、写文案还是问问题？
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-400 sm:mt-4 sm:text-base sm:leading-7">
          用平常话说出想法；需要画图时，我会帮你整理成可直接生成图片的提示词。
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:mt-9 sm:grid-cols-2">
        {examples.map((example, index) => {
          const Icon = example.icon;
          return (
            <button
              key={example.text}
              className="animate-fade-in-up group rounded-2xl border border-zinc-200 bg-white/88 p-3.5 text-left shadow-[0_18px_45px_-38px_rgba(24,24,27,0.65)] transition hover:-translate-y-0.5 hover:border-zinc-300 hover:bg-white dark:border-white/10 dark:bg-white/8 dark:hover:bg-white/12 sm:p-4"
              style={{ animationDelay: `${index * 55}ms` }}
              onClick={() => onPick(example.text)}
              type="button"
            >
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 transition group-hover:bg-zinc-950 group-hover:text-white dark:bg-white/10 dark:text-zinc-200 dark:group-hover:bg-white dark:group-hover:text-zinc-950 sm:mb-4">
                <Icon />
              </span>
              <span className="text-sm font-medium leading-6 text-zinc-900 dark:text-zinc-100">{example.text}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 max-w-2xl">
        <OceanPickPromo compact />
      </div>
    </div>
  );
}
