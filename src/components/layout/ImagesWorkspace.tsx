"use client";

import { FormEvent, useEffect, useState } from "react";
import { ClipboardCopyIcon, DownloadIcon, ImageIcon, MagicWandIcon, ReloadIcon } from "@radix-ui/react-icons";
import { OceanPickPromo } from "@/components/layout/OceanPickPromo";
import { Button } from "@/components/ui/Button";
import { Field, HelperText, Label, Select, Textarea } from "@/components/ui/Field";
import { Toast } from "@/components/ui/Toast";
import { readClientShareToken } from "@/lib/share-token-client";
import type { AppConfig, ImageGeneration } from "@/types/domain";

const sizes = ["1024x1024", "1024x1536", "1536x1024"] as const;

const promptTemplates = [
  {
    title: "头像",
    prompt: "画一张适合做微信头像的可爱插画：一只微笑的小猫，抱着咖啡杯，暖色灯光，干净背景，圆形构图，柔和线条，治愈风格"
  },
  {
    title: "商品图",
    prompt: "生成一张电商商品主图：一瓶护手霜放在浅色桌面上，旁边有花瓣和柔软毛巾，自然光，高级简洁，适合小红书种草"
  },
  {
    title: "海报",
    prompt: "设计一张春季促销海报背景：清新的绿色和白色，花朵点缀，中心留出文字区域，明亮干净，适合手机竖版海报"
  },
  {
    title: "壁纸",
    prompt: "画一张手机壁纸：夜晚窗边的小书桌，台灯、书本和一杯热茶，窗外有城市灯光，安静温暖，细节丰富"
  }
] as const;

export function ImagesWorkspace() {
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState<(typeof sizes)[number]>("1024x1024");
  const [imageModel, setImageModel] = useState("gpt-image-1");
  const [images, setImages] = useState<ImageGeneration[]>([]);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [shareToken, setShareToken] = useState("");
  const [toast, setToast] = useState<{ message: string; variant: "error" | "success" | "info" }>({
    message: "",
    variant: "info"
  });

  async function loadData() {
    setLoading(true);
    setToast({ message: "", variant: "info" });
    try {
      const [configResponse, historyResponse, meResponse] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/images/history"),
        fetch("/api/auth/me")
      ]);
      const configData = await configResponse.json();
      const historyData = await historyResponse.json();
      const meData = await meResponse.json().catch(() => ({}));

      if (!configResponse.ok) throw new Error(configData.error || "配置加载失败。");
      if (!historyResponse.ok) throw new Error(historyData.error || "图片历史加载失败。");

      setConfig(configData);
      setImageModel(configData.imageModel);
      setImages(historyData.images);
      setIsAuthenticated(Boolean(meData.user));
    } catch (loadError) {
      setToast({
        message: loadError instanceof Error ? loadError.message : "图片历史加载失败。",
        variant: "error"
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setShareToken(readClientShareToken());
    void loadData();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = prompt.trim();
    if (!value || generating) return;

    setGenerating(true);
    setToast({ message: "", variant: "info" });
    try {
      const response = await fetch("/api/images/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: value, size, model: imageModel, ...(shareToken ? { shareToken } : {}) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "图片生成失败。");

      setImages((current) => [data.image, ...current]);
      setToast({ message: "图片已生成并保存到历史记录。", variant: "success" });
    } catch (generateError) {
      setToast({
        message: generateError instanceof Error ? generateError.message : "图片生成失败。",
        variant: "error"
      });
    } finally {
      setGenerating(false);
    }
  }

  async function copyPrompt(value: string) {
    await navigator.clipboard.writeText(value);
    setToast({ message: "提示词已复制。", variant: "success" });
  }

  return (
    <main className="mx-auto grid max-w-7xl gap-4 px-3 pb-[calc(6rem_+_env(safe-area-inset-bottom))] pt-4 md:grid-cols-[390px_1fr] md:gap-6 md:px-6 md:py-6">
      <div className="fixed left-1/2 top-24 z-30 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2">
        <Toast message={toast.message} variant={toast.variant} onClose={() => setToast({ message: "", variant: "info" })} />
      </div>

      <section className="app-surface h-fit rounded-[22px] p-4 backdrop-blur-xl sm:p-5 md:sticky md:top-24 md:rounded-[24px]">
        <div className="mb-4 md:mb-6">
          <div className="mb-3 inline-flex h-9 items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-medium text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200 md:mb-4 md:h-10">
            <MagicWandIcon />
            AI 画图
          </div>
          <h1 className="text-2xl font-semibold leading-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">把想法画成图片</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400 md:mt-3">
            用平常话描述画面，也可以先点示例再改。生成结果会保存到你的账号下。
          </p>
        </div>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <Field>
            <Label htmlFor="prompt">你想画什么？</Label>
            <Textarea
              id="prompt"
              rows={7}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="例如：画一只抱着咖啡杯的可爱猫咪，暖色灯光，干净背景，适合做头像..."
              className="min-h-[128px] sm:min-h-[216px]"
              required
            />
            <HelperText className="hidden sm:block">写清主体、用途、风格、颜色和比例，生成效果会更稳定。</HelperText>
            <div className="grid auto-cols-[8.75rem] grid-flow-col gap-2 overflow-x-auto pb-1 sm:grid-flow-row sm:grid-cols-2 sm:overflow-visible sm:pb-0">
              {promptTemplates.map((template) => (
                <button
                  key={template.title}
                  type="button"
                  onClick={() => setPrompt(template.prompt)}
                  className="rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-left text-xs font-medium text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 dark:border-white/10 dark:bg-white/6 dark:text-zinc-300 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-100"
                >
                  {template.title}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-1">
            <Field>
              <Label htmlFor="image-model">模型</Label>
              <Select id="image-model" value={imageModel} onChange={(event) => setImageModel(event.target.value)}>
                {(config?.imageModels?.length ? config.imageModels : [imageModel]).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>

            <Field>
              <Label htmlFor="size">尺寸</Label>
              <Select id="size" value={size} onChange={(event) => setSize(event.target.value as (typeof sizes)[number])}>
                {sizes.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Button type="submit" size="lg" disabled={generating || !prompt.trim()} className="mt-1 w-full">
            {generating ? <ReloadIcon className="animate-spin" /> : <ImageIcon />}
            {generating ? "生成中" : "生成图片"}
          </Button>
        </form>

        <div className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-3 text-sm leading-6 text-zinc-600 dark:border-white/10 dark:bg-white/6 dark:text-zinc-400">
          当前模型：<span className="font-medium text-zinc-900 dark:text-zinc-100">{imageModel || config?.imageModel || "加载中"}</span>
        </div>

        <div className="mt-4">
          <OceanPickPromo compact />
        </div>
      </section>

      <section className="min-w-0">
        <div className="mb-4 flex flex-col items-stretch justify-between gap-3 sm:mb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">生成历史</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-500">仅展示当前登录用户的记录。</p>
          </div>
          <Button variant="secondary" size="sm" onClick={loadData} className="w-full sm:w-auto">
            <ReloadIcon />
            刷新
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-3 min-[520px]:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="aspect-square animate-pulse rounded-[22px] bg-zinc-200/80 dark:bg-white/8 md:rounded-[24px]" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <div className="flex min-h-[300px] items-center justify-center rounded-[22px] border border-dashed border-zinc-300 bg-white/70 p-6 text-center dark:border-white/10 dark:bg-white/6 md:min-h-[430px] md:rounded-[24px] md:p-8">
            <div>
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
                <ImageIcon />
              </div>
              <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-100">还没有图片记录</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                生成第一张图片后，历史记录会显示在这里。
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 min-[520px]:grid-cols-2 sm:gap-4 xl:grid-cols-3">
            {images.map((image) => (
              <article
                key={image.id}
                className="group overflow-hidden rounded-[22px] border border-zinc-200 bg-white shadow-[0_18px_45px_-38px_rgba(24,24,27,0.65)] transition hover:-translate-y-0.5 hover:border-zinc-300 dark:border-white/10 dark:bg-white/8 dark:hover:bg-white/12 md:rounded-[24px]"
              >
                <div className="relative aspect-square bg-zinc-100 dark:bg-zinc-900">
                  <img src={image.imageUrl} alt={image.prompt} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-3 bottom-3 flex translate-y-0 justify-end gap-2 opacity-100 transition sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                    <a
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-zinc-900 shadow-[0_12px_25px_-18px_rgba(0,0,0,0.65)] backdrop-blur transition hover:bg-white"
                      href={image.imageUrl}
                      download
                      aria-label="下载图片"
                    >
                      <DownloadIcon />
                    </a>
                    <button
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/90 text-zinc-900 shadow-[0_12px_25px_-18px_rgba(0,0,0,0.65)] backdrop-blur transition hover:bg-white"
                      onClick={() => void copyPrompt(image.prompt)}
                      aria-label="复制提示词"
                      type="button"
                    >
                      <ClipboardCopyIcon />
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 p-4">
                  <div className="max-h-20 overflow-hidden text-sm leading-6 text-zinc-800 dark:text-zinc-200">{image.prompt}</div>
                  <div className="flex flex-wrap gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="rounded-lg bg-zinc-100 px-2 py-1 dark:bg-white/10">{image.size}</span>
                    <span className="rounded-lg bg-zinc-100 px-2 py-1 dark:bg-white/10">{image.model}</span>
                  </div>
                  <div className="text-xs text-zinc-400 dark:text-zinc-600">{new Date(image.createdAt).toLocaleString()}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
