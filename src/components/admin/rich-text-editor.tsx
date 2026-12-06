"use client";

import { useEffect, useRef, useCallback } from "react";
import {
  Bold,
  ExternalLink,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Undo2,
  BookMarked,
  Youtube,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onInsertImage?: () => void;
  placeholder?: string;
  className?: string;
}

type CommandKey = "undo" | "h2" | "h3" | "bold" | "italic" | "ul" | "ol" | "quote" | "link" | "image" | "youtube" | "bible" | "divider";

interface CommandSpec {
  key: CommandKey;
  icon: React.ReactNode;
  label: string;
}

/**
 * Practical rich-text editor for ministry content. Produces clean HTML that
 * renders through the same prose pipeline as the public teachings pages.
 */
export function RichTextEditor({ value, onChange, onInsertImage, placeholder, className }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtml = useRef(value);

  // Sync external value changes (e.g. loading a post) into the editor.
  useEffect(() => {
    if (editorRef.current && value !== lastHtml.current) {
      editorRef.current.innerHTML = value;
      lastHtml.current = value;
    }
  }, [value]);

  const emitChange = useCallback(() => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastHtml.current = html;
    onChange(html);
  }, [onChange]);

  const exec = useCallback(
    (command: string, argument?: string) => {
      editorRef.current?.focus();
      document.execCommand(command, false, argument);
      emitChange();
    },
    [emitChange],
  );

  const insertHtml = useCallback(
    (html: string) => {
      editorRef.current?.focus();
      document.execCommand("insertHTML", false, html);
      emitChange();
    },
    [emitChange],
  );

  const promptLink = () => {
    const url = window.prompt("Link URL", "https://");
    if (url && /^(https?:\/\/|\/|mailto:)/i.test(url.trim())) {
      exec("createLink", url.trim());
    }
  };

  const runCommand = useCallback(
    (key: CommandKey) => {
      switch (key) {
        case "undo":
          return exec("undo");
        case "h2":
          return exec("formatBlock", "<h2>");
        case "h3":
          return exec("formatBlock", "<h3>");
        case "bold":
          return exec("bold");
        case "italic":
          return exec("italic");
        case "ul":
          return exec("insertUnorderedList");
        case "ol":
          return exec("insertOrderedList");
        case "quote":
          return exec("formatBlock", "<blockquote>");
        case "link": {
          const url = window.prompt("Link URL", "https://");
          if (url && /^(https?:\/\/|\/|mailto:)/i.test(url.trim())) {
            exec("createLink", url.trim());
          }
          return;
        }
        case "image":
          return onInsertImage?.();
        case "youtube": {
          const url = window.prompt("YouTube video URL", "https://www.youtube.com/watch?v=");
          if (!url) return;
          const match = url.match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/);
          if (!match) {
            window.alert("That does not look like a YouTube video URL.");
            return;
          }
          return insertHtml(
            `<div style="max-width:100%"><iframe src="https://www.youtube.com/embed/${match[1]}" title="YouTube video" width="100%" height="360" style="border:0;border-radius:8px" allowfullscreen loading="lazy"></iframe></div><p></p>`,
          );
        }
        case "bible": {
          const reference = window.prompt("Bible reference (e.g. John 3:16)", "");
          if (!reference) return;
          const text = window.prompt("Quote text", "");
          return insertHtml(
            `<blockquote class="bible-quote"><p>${escapeHtml(text || "")}</p><cite>— ${escapeHtml(reference)}</cite></blockquote><p></p>`,
          );
        }
        case "divider":
          return insertHtml("<hr /><p></p>");
      }
    },
    [exec, insertHtml, onInsertImage],
  );

  return (
    <div className={cn("overflow-hidden rounded-lg border border-input bg-background", className)}>
      <div className="flex flex-wrap gap-0.5 border-b border-input bg-muted/60 p-1.5" role="toolbar" aria-label="Formatting">
        {(
          [
            { key: "undo" as CommandKey, icon: <Undo2 className="h-4 w-4" />, label: "Undo" },
            { key: "h2" as CommandKey, icon: <Heading2 className="h-4 w-4" />, label: "Heading 2" },
            { key: "h3" as CommandKey, icon: <Heading3 className="h-4 w-4" />, label: "Heading 3" },
            { key: "bold" as CommandKey, icon: <Bold className="h-4 w-4" />, label: "Bold" },
            { key: "italic" as CommandKey, icon: <Italic className="h-4 w-4" />, label: "Italic" },
            { key: "ul" as CommandKey, icon: <List className="h-4 w-4" />, label: "Bullet list" },
            { key: "ol" as CommandKey, icon: <ListOrdered className="h-4 w-4" />, label: "Numbered list" },
            { key: "quote" as CommandKey, icon: <Quote className="h-4 w-4" />, label: "Quotation" },
            { key: "link" as CommandKey, icon: <Link2 className="h-4 w-4" />, label: "Insert link" },
            ...(onInsertImage
              ? [{ key: "image" as CommandKey, icon: <ImageIcon className="h-4 w-4" />, label: "Insert image from library" }]
              : []),
            { key: "youtube" as CommandKey, icon: <Youtube className="h-4 w-4" />, label: "Embed YouTube video" },
            { key: "bible" as CommandKey, icon: <BookMarked className="h-4 w-4" />, label: "Insert Bible reference" },
            { key: "divider" as CommandKey, icon: <ExternalLink className="h-4 w-4" />, label: "Insert divider" },
          ] satisfies CommandSpec[]
        ).map((command) => (
          <button
            key={command.key}
            type="button"
            onClick={() => runCommand(command.key)}
            title={command.label}
            aria-label={command.label}
            className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            {command.icon}
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        aria-label="Article content"
        data-placeholder={placeholder}
        className={cn(
          "prose prose-sm sm:prose-base dark:prose-invert max-w-none min-h-[240px] overflow-y-auto p-4 leading-relaxed",
          "[&_img]:mx-auto [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-lg",
          "[&_blockquote]:border-l-4 [&_blockquote]:border-gold [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
          "[&_blockquote.bible-quote]:bg-muted/50 [&_blockquote.bible-quote]:p-3 [&_blockquote.bible-quote]:rounded-r-lg",
          "[&_cite]:not-italic [&_cite]:font-semibold [&_cite]:text-royal dark:[&_cite]:text-gold",
          "[&_iframe]:w-full [&_iframe]:rounded-lg",
          "focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none"
        )}
      />
      <style jsx global>{`
        .bible-quote p { margin: 0 0 0.25rem; }
      `}</style>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
