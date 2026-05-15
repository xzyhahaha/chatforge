"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChatBubbleIcon,
  ExitIcon,
  GearIcon,
  ImageIcon,
  MoonIcon,
  PersonIcon,
  ReaderIcon,
  SunIcon
} from "@radix-ui/react-icons";
import { clsx } from "clsx";
import { Button } from "@/components/ui/Button";

const navItems = [
  { href: "/chat", label: "对话", icon: ReaderIcon },
  { href: "/images", label: "图片", icon: ImageIcon },
  { href: "/settings", label: "设置", icon: GearIcon }
];

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("chatforge-theme");
    const nextDark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", nextDark);
    setDark(nextDark);

    void fetch("/api/auth/me")
      .then((response) => response.json())
      .then((data: { user?: unknown }) => setIsAuthenticated(Boolean(data.user)))
      .catch(() => setIsAuthenticated(false));
  }, []);

  function toggleTheme() {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    window.localStorage.setItem("chatforge-theme", nextDark ? "dark" : "light");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
    <header className="sticky top-0 z-30 h-14 w-full shrink-0 border-b border-zinc-200/80 bg-white/92 px-2.5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/88 md:px-4">
      <div className="flex h-full w-full items-center justify-between gap-3">
        <Link
          href="/chat"
          className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 text-sm font-semibold text-zinc-950 shadow-[0_12px_35px_-28px_rgba(24,24,27,0.75)] transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/8 dark:text-zinc-100 dark:hover:bg-white/12 sm:gap-3 sm:px-3"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 text-white transition group-hover:scale-[1.03] dark:bg-white dark:text-zinc-950">
            <ChatBubbleIcon />
          </span>
          <span className="hidden sm:inline">ChatForge</span>
        </Link>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-xl border border-zinc-200 bg-white/90 p-1 shadow-[0_14px_42px_-32px_rgba(24,24,27,0.7)] backdrop-blur-xl dark:border-white/10 dark:bg-white/8 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "inline-flex h-9 min-w-20 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-[background,color,box-shadow,transform] duration-200 active:scale-[0.98]",
                  active
                    ? "bg-zinc-950 text-white shadow-[0_10px_22px_-14px_rgba(24,24,27,0.85)] dark:bg-white dark:text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                )}
              >
                <Icon />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? "切换到浅色模式" : "切换到深色模式"}>
            {dark ? <SunIcon /> : <MoonIcon />}
          </Button>
          {isAuthenticated ? (
            <>
              <Button variant="ghost" size="sm" onClick={logout} className="hidden sm:inline-flex">
                <ExitIcon />
                <span>退出</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={logout} className="sm:hidden" aria-label="退出登录">
                <ExitIcon />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => router.push("/login")} className="hidden sm:inline-flex">
                <PersonIcon />
                <span>登录</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={() => router.push("/login")} className="sm:hidden" aria-label="登录">
                <PersonIcon />
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
    <nav className="fixed inset-x-3 bottom-2 z-40 grid grid-cols-3 gap-1 rounded-2xl border border-zinc-200 bg-white/92 p-1 shadow-[0_22px_60px_-34px_rgba(24,24,27,0.8)] backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/88 md:hidden">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            title={item.label}
            className={clsx(
              "inline-flex h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition-[background,color,box-shadow,transform] duration-200 active:scale-[0.98]",
              active
                ? "bg-zinc-950 text-white shadow-[0_10px_22px_-14px_rgba(24,24,27,0.85)] dark:bg-white dark:text-zinc-950"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
            )}
          >
            <Icon />
            <span className="max-w-full truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
    </>
  );
}
