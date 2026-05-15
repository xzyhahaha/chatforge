"use client";

import { ReactNode, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { CheckIcon, CopyIcon } from "@radix-ui/react-icons";
import { clsx } from "clsx";

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = node.props as { children?: ReactNode };
    return extractText(props.children);
  }
  return "";
}

function CodeBlock({ children, code, language }: { children: ReactNode; code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="code-block my-3">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2">
        <span className="text-xs font-medium text-zinc-400">{language}</span>
        <button
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
          onClick={copyCode}
          type="button"
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      components={{
        a: ({ className, ...props }) => (
          <a className={clsx("font-medium", className)} target="_blank" rel="noreferrer" {...props} />
        ),
        code: ({ className, children, ...props }) => (
          <code className={className} {...props}>
            {children}
          </code>
        ),
        pre: ({ children }) => {
          const code = extractText(children);
          const child = Array.isArray(children) ? children[0] : children;
          const className =
            child && typeof child === "object" && "props" in child
              ? String((child.props as { className?: string }).className ?? "")
              : "";
          const language = className.match(/language-([\w-]+)/)?.[1] ?? "code";
          return (
            <CodeBlock code={code.trimEnd()} language={language}>
              {children}
            </CodeBlock>
          );
        }
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
