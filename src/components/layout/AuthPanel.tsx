"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRightIcon, ChatBubbleIcon, LightningBoltIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/Button";
import { Field, HelperText, Input, Label } from "@/components/ui/Field";
import { Toast } from "@/components/ui/Toast";
import { WechatSponsorCard } from "@/components/layout/WechatSponsorCard";

type AuthPanelProps = {
  mode: "login" | "register";
};

export function AuthPanel({ mode }: AuthPanelProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isLogin = mode === "login";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`/api/auth/${isLogin ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          ...(isLogin ? {} : { name })
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "请求失败，请稍后重试。");
      }

      const nextUrl =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next") || "/chat"
          : "/chat";
      router.replace(nextUrl);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "请求失败，请稍后重试。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] bg-zinc-100 dark:bg-zinc-950 lg:grid-cols-[0.95fr_1.05fr]">
      <section className="hidden border-r border-white/10 bg-zinc-950 px-10 py-12 text-zinc-100 lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="mb-16 inline-flex h-11 items-center gap-3 rounded-2xl border border-white/10 bg-white/6 px-3.5 text-sm font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white text-zinc-950">
              <ChatBubbleIcon />
            </span>
            ChatForge
          </div>
          <h1 className="max-w-lg text-4xl font-semibold leading-tight text-white xl:text-5xl">
            面向日常使用的 AI 聊天与画图助手
          </h1>
          <div className="mt-8 grid max-w-md gap-3">
            {["聊天问答", "AI 画图", "历史保存"].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/6 px-4 py-3 text-sm text-zinc-300">
                <LightningBoltIcon className="text-emerald-300" />
                {item}
              </div>
            ))}
          </div>
        </div>
        <div className="max-w-md border-t border-white/10 pt-6 text-sm leading-7 text-zinc-400">
          适合普通用户写文案、问问题、做配图，并保留自己的聊天和图片记录。
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="mb-5 inline-flex h-11 items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-3.5 text-sm font-semibold text-zinc-950 dark:border-white/10 dark:bg-white/8 dark:text-zinc-100">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                <ChatBubbleIcon />
              </span>
              ChatForge
            </div>
            <h1 className="text-3xl font-semibold text-zinc-950 dark:text-zinc-50">
              {isLogin ? "登录账号" : "创建账号"}
            </h1>
          </div>

          <div className="app-surface rounded-[24px] p-6 backdrop-blur-xl">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                {isLogin ? "登录 ChatForge" : "注册 ChatForge"}
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {isLogin ? "请输入账号信息以进入工作台。" : "创建账号后即可开始使用工作台。"}
              </p>
            </div>

            <form className="grid gap-4" onSubmit={handleSubmit}>
              {!isLogin && (
                <Field>
                  <Label htmlFor="name">昵称</Label>
                  <Input
                    id="name"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="例如 Chen"
                  />
                  <HelperText>用于在工作台中显示你的账号名称。</HelperText>
                </Field>
              )}

              <Field>
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </Field>

              <Field>
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isLogin ? "输入密码" : "至少 8 位"}
                  minLength={isLogin ? 1 : 8}
                  required
                />
              </Field>

              {error && (
                <Toast message={error} variant="error" onClose={() => setError("")} />
              )}

              <Button type="submit" size="lg" disabled={loading} className="mt-1 w-full">
                {loading ? "处理中" : isLogin ? "登录" : "注册"}
                <ArrowRightIcon />
              </Button>
            </form>

            <div className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
              {isLogin ? "还没有账号？" : "已经有账号？"}
              <Link className="ml-1 font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200" href={isLogin ? "/register" : "/login"}>
                {isLogin ? "去注册" : "去登录"}
              </Link>
            </div>
          </div>

          <div className="mt-4">
            <WechatSponsorCard />
          </div>
        </div>
      </section>
    </main>
  );
}
