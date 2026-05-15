"use client";

import { type FormEvent, useEffect, useState } from "react";
import {
  CheckCircledIcon,
  ClipboardCopyIcon,
  CrossCircledIcon,
  Link2Icon,
  LockClosedIcon,
  PlusIcon,
  ReloadIcon,
  RowsIcon,
  TrashIcon,
  TokensIcon
} from "@radix-ui/react-icons";
import { Button } from "@/components/ui/Button";
import { Field, Input, Label } from "@/components/ui/Field";
import { OceanPickPromo } from "@/components/layout/OceanPickPromo";
import { WechatSponsorCard } from "@/components/layout/WechatSponsorCard";
import { Toast } from "@/components/ui/Toast";
import type { AppConfig, ShareLink, User } from "@/types/domain";

type SettingRowProps = {
  label: string;
  value: string;
  description: string;
};

function SettingRow({ label, value, description }: SettingRowProps) {
  return (
    <div className="grid gap-2 border-b border-zinc-200/80 py-4 last:border-b-0 dark:border-white/10">
      <div className="grid gap-3 sm:flex sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <dt className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{label}</dt>
          <p className="mt-1 text-xs leading-5 text-zinc-500 dark:text-zinc-400">{description}</p>
        </div>
        <dd className="w-fit max-w-full break-words rounded-xl bg-zinc-100 px-3 py-2 text-left text-sm font-medium text-zinc-800 dark:bg-white/8 dark:text-zinc-200 sm:max-w-[55%] sm:text-right">
          {value}
        </dd>
      </div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="app-surface rounded-[22px] p-4 backdrop-blur-xl sm:p-5 md:rounded-[24px]">
      <div className="mb-2 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
          {icon}
        </div>
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">{title}</h2>
      </div>
      <dl>{children}</dl>
    </section>
  );
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "-";
}

export function SettingsWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [shareLabel, setShareLabel] = useState("");
  const [latestShareUrl, setLatestShareUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingShareLinks, setLoadingShareLinks] = useState(false);
  const [creatingShareLink, setCreatingShareLink] = useState(false);
  const [revokingShareLinkId, setRevokingShareLinkId] = useState("");
  const [toast, setToast] = useState<{ message: string; variant: "error" | "success" | "info" }>({
    message: "",
    variant: "info"
  });

  async function loadShareLinks() {
    setLoadingShareLinks(true);
    try {
      const response = await fetch("/api/admin/share-links");
      const data = (await response.json()) as { shareLinks?: ShareLink[]; error?: string };
      if (!response.ok) throw new Error(data.error || "分享链接加载失败。");
      setShareLinks(data.shareLinks ?? []);
    } catch (loadError) {
      setToast({
        message: loadError instanceof Error ? loadError.message : "分享链接加载失败。",
        variant: "error"
      });
    } finally {
      setLoadingShareLinks(false);
    }
  }

  async function loadSettings(showSuccess = false) {
    setLoading(true);
    try {
      const [meResponse, configResponse] = await Promise.all([fetch("/api/auth/me"), fetch("/api/config")]);
      const meData = (await meResponse.json()) as { user: User | null; error?: string };
      const configData = (await configResponse.json()) as AppConfig & { error?: string };

      if (!meResponse.ok) throw new Error(meData.error || "用户信息加载失败。");
      if (!configResponse.ok) throw new Error(configData.error || "配置加载失败。");

      setUser(meData.user);
      setConfig(configData);
      if (meData.user?.isAdmin) {
        await loadShareLinks();
      } else {
        setShareLinks([]);
      }
      if (showSuccess) setToast({ message: "配置已重新加载。", variant: "success" });
    } catch (loadError) {
      setToast({
        message: loadError instanceof Error ? loadError.message : "设置加载失败。",
        variant: "error"
      });
    } finally {
      setLoading(false);
    }
  }

  async function createShareLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreatingShareLink(true);
    setToast({ message: "", variant: "info" });
    try {
      const response = await fetch("/api/admin/share-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: shareLabel.trim() || undefined })
      });
      const data = (await response.json()) as { shareLink?: ShareLink; error?: string };
      const createdShareLink = data.shareLink;
      const shareUrl = createdShareLink?.shareUrl;
      if (!response.ok || !createdShareLink || !shareUrl) throw new Error(data.error || "分享链接生成失败。");

      setLatestShareUrl(shareUrl);
      setShareLinks((current) => [createdShareLink, ...current.filter((item) => item.id !== createdShareLink.id)]);
      setShareLabel("");
      let copied = true;
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        copied = false;
      }
      setToast({ message: copied ? "分享链接已生成并复制。" : "分享链接已生成，请手动复制。", variant: "success" });
    } catch (createError) {
      setToast({
        message: createError instanceof Error ? createError.message : "分享链接生成失败。",
        variant: "error"
      });
    } finally {
      setCreatingShareLink(false);
    }
  }

  async function copyShareUrl(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setToast({ message: "分享链接已复制。", variant: "success" });
    } catch {
      setToast({ message: "复制失败，请手动复制。", variant: "error" });
    }
  }

  async function revokeShareLink(shareLinkId: string) {
    setRevokingShareLinkId(shareLinkId);
    try {
      const response = await fetch(`/api/admin/share-links/${shareLinkId}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "分享链接停用失败。");
      setShareLinks((current) =>
        current.map((item) => (item.id === shareLinkId ? { ...item, revokedAt: new Date().toISOString() } : item))
      );
      setToast({ message: "分享链接已停用。", variant: "success" });
    } catch (revokeError) {
      setToast({
        message: revokeError instanceof Error ? revokeError.message : "分享链接停用失败。",
        variant: "error"
      });
    } finally {
      setRevokingShareLinkId("");
    }
  }

  useEffect(() => {
    void loadSettings();
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-[calc(6rem_+_env(safe-area-inset-bottom))] pt-5 md:px-6 md:py-8">
      <div className="fixed left-1/2 top-24 z-30 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2">
        <Toast message={toast.message} variant={toast.variant} onClose={() => setToast({ message: "", variant: "info" })} />
      </div>

      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-4 inline-flex h-10 items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-medium text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
            <RowsIcon />
            Settings
          </div>
          <h1 className="text-3xl font-semibold leading-tight text-zinc-950 dark:text-zinc-50">账号与模型配置</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            服务端会基于当前 Sub2API 或 OpenAI API Key 自动发现可见模型，并保留环境变量配置作为默认值和兜底；页面只展示配置状态，不暴露完整 Key。
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadSettings(true)} disabled={loading}>
          <ReloadIcon className={loading ? "animate-spin" : ""} />
          重新加载
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <Panel title="当前用户" icon={<LockClosedIcon />}>
          <SettingRow label="昵称" value={user?.name || "加载中"} description="当前登录账号的显示名称。" />
          <SettingRow label="邮箱" value={user?.email || "加载中"} description="用于登录和隔离个人会话、图片历史。" />
          <SettingRow label="权限" value={user?.isAdmin ? "管理员" : "普通账号"} description="管理员可生成无需登录、无限使用的分享链接。" />
          <SettingRow label="密码存储" value="bcrypt hash" description="服务端只保存哈希值，不在前端展示密码信息。" />
        </Panel>

        {user?.isAdmin ? (
          <Panel title="分享访问" icon={<Link2Icon />}>
            <form className="grid gap-3 border-b border-zinc-200/80 py-4 dark:border-white/10" onSubmit={createShareLink}>
              <Field>
                <Label htmlFor="share-label">链接备注</Label>
                <Input
                  id="share-label"
                  value={shareLabel}
                  maxLength={80}
                  onChange={(event) => setShareLabel(event.target.value)}
                  placeholder="例如：客户演示、团队试用"
                />
              </Field>
              <Button type="submit" disabled={creatingShareLink}>
                {creatingShareLink ? <ReloadIcon className="animate-spin" /> : <PlusIcon />}
                {creatingShareLink ? "生成中" : "生成无限分享链接"}
              </Button>
            </form>

            {latestShareUrl ? (
              <div className="grid gap-2 border-b border-zinc-200/80 py-4 dark:border-white/10">
                <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">最新链接</div>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1 break-all rounded-xl bg-zinc-100 px-3 py-2 text-xs leading-5 text-zinc-700 dark:bg-white/8 dark:text-zinc-300">
                    {latestShareUrl}
                  </div>
                  <Button type="button" variant="secondary" size="icon" onClick={() => void copyShareUrl(latestShareUrl)} aria-label="复制最新分享链接">
                    <ClipboardCopyIcon />
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="grid gap-1 py-3">
              {loadingShareLinks ? (
                <div className="py-4 text-sm text-zinc-500 dark:text-zinc-400">分享链接加载中。</div>
              ) : shareLinks.length === 0 ? (
                <div className="py-4 text-sm text-zinc-500 dark:text-zinc-400">还没有分享链接。</div>
              ) : (
                shareLinks.map((shareLink) => (
                  <div
                    key={shareLink.id}
                    className="flex items-start justify-between gap-3 border-b border-zinc-200/80 py-3 last:border-b-0 dark:border-white/10"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="break-words text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {shareLink.label || "未命名分享链接"}
                        </div>
                        <span className="rounded-lg bg-zinc-100 px-2 py-1 text-xs text-zinc-500 dark:bg-white/8 dark:text-zinc-400">
                          {shareLink.tokenPrefix}...
                        </span>
                        <span className={shareLink.revokedAt ? "text-xs text-red-500" : "text-xs text-emerald-600 dark:text-emerald-300"}>
                          {shareLink.revokedAt ? "已停用" : "可使用"}
                        </span>
                      </div>
                      <div className="mt-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                        使用 {shareLink.useCount} 次 · 创建 {formatDate(shareLink.createdAt)} · 最近 {formatDate(shareLink.lastUsedAt)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {shareLink.shareUrl ? (
                        <Button type="button" variant="ghost" size="icon" onClick={() => void copyShareUrl(shareLink.shareUrl || "")} aria-label="复制分享链接">
                          <ClipboardCopyIcon />
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={Boolean(shareLink.revokedAt) || revokingShareLinkId === shareLink.id}
                        onClick={() => void revokeShareLink(shareLink.id)}
                        aria-label="停用分享链接"
                      >
                        {revokingShareLinkId === shareLink.id ? <ReloadIcon className="animate-spin" /> : <TrashIcon />}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Panel>
        ) : null}

        <Panel title="服务端模型" icon={<TokensIcon />}>
          <SettingRow
            label="默认对话模型"
            value={config?.chatModel || "加载中"}
            description="聊天页初始选中的模型，来自服务端配置。"
          />
          <SettingRow
            label="可选对话模型"
            value={config?.chatModels?.join("、") || "加载中"}
            description="模型选择器中展示的对话模型列表。"
          />
          <SettingRow
            label="默认图片模型"
            value={config?.imageModel || "加载中"}
            description="图片生成页初始使用的模型。"
          />
          <SettingRow
            label="可选图片模型"
            value={config?.imageModels?.join("、") || "加载中"}
            description="图片生成页可切换的模型列表。"
          />
        </Panel>

        <Panel title="AI Provider 与代理" icon={config?.hasOpenAIKey ? <CheckCircledIcon /> : <CrossCircledIcon />}>
          <SettingRow
            label="Sub2API / OpenAI API Key"
            value={config?.hasOpenAIKey ? "已在服务端配置" : "未配置"}
            description="只展示是否存在，不返回完整密钥。"
          />
          <SettingRow
            label="Base URL"
            value="由服务端环境变量管理"
            description="当前 API 未向前端暴露 Base URL 明文，避免误泄露部署细节。"
          />
          <SettingRow
            label="对话接口模式"
            value={config?.chatEndpoint || "加载中"}
            description="auto 会在 Responses 与 Chat Completions 之间自动兼容。"
          />
          <SettingRow
            label="请求代理"
            value="后端代理"
            description="聊天和图片请求先进入 Next API，再调用已配置的 AI Provider。"
          />
          <div className="grid gap-3 py-4">
            <OceanPickPromo />
            <WechatSponsorCard />
          </div>
        </Panel>

        <Panel title="限流策略" icon={<ReloadIcon />}>
          <SettingRow
            label="每分钟限制"
            value={`${config?.rateLimit.perMinute ?? "-"} 次`}
            description="用于保护服务端代理免受短时间高频请求冲击。"
          />
          <SettingRow
            label="每日限制"
            value={`${config?.rateLimit.perDay ?? "-"} 次`}
            description="按账号维度控制每日调用量。"
          />
          <SettingRow
            label="保存方式"
            value="服务端配置"
            description="如需修改默认值，请调整部署环境变量后重新加载服务。"
          />
        </Panel>
      </div>
    </main>
  );
}
