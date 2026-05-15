export function WechatSponsorCard() {
  return (
    <div className="rounded-[20px] border border-emerald-200 bg-white p-4 shadow-[0_18px_44px_-34px_rgba(4,120,87,0.65)] dark:border-emerald-400/20 dark:bg-white/8">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">微信赞助支持</div>
          <p className="mt-1 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
            如果 ChatForge 对你有帮助，可以扫码用微信支付赞助，感谢支持持续维护。
          </p>
        </div>
        <div className="mx-auto w-full max-w-[220px] rounded-2xl border border-zinc-200 bg-zinc-50 p-2 dark:border-white/10 dark:bg-white sm:max-w-[180px]">
          <img
            src="/wechat-sponsor.jpg"
            alt="微信赞助收款二维码"
            width={828}
            height={1147}
            className="block h-auto w-full rounded-xl"
            decoding="async"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
