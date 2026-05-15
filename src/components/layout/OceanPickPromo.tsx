import { ArrowTopRightIcon, LightningBoltIcon } from "@radix-ui/react-icons";

export function OceanPickPromo({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href="https://www.oceanpick.store/"
      target="_blank"
      rel="noreferrer"
      className="group block rounded-[20px] border border-emerald-200 bg-emerald-50/80 p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:hover:border-emerald-300/35 dark:hover:bg-emerald-400/15"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-[0_12px_26px_-22px_rgba(4,120,87,0.75)] dark:bg-emerald-950/60 dark:text-emerald-200">
            <LightningBoltIcon />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">推荐中转站 OceanPick</div>
            <p className="mt-1 text-xs leading-5 text-emerald-800/80 dark:text-emerald-100/72">
              {compact
                ? "用于配置 Sub2API / OpenAI 兼容 Key，适合给 ChatForge 做服务端接入。"
                : "需要稳定的 AI API 中转与 OpenAI 兼容接入时，可以从 OceanPick 获取 Key，再填入服务端环境变量。"}
            </p>
          </div>
        </div>
        <ArrowTopRightIcon className="mt-1 shrink-0 text-emerald-700 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-emerald-200" />
      </div>
    </a>
  );
}
