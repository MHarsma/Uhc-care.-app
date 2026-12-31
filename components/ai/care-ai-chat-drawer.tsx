"use client";

import * as React from "react";
import {
  Sparkles,
  X,
  ArrowUp,
  SquarePen,
  Copy,
  Check,
} from "lucide-react";
import { periodApi, PeriodsResponse } from "@/lib/api/period";
import { cn } from "@/lib/utils";
import { getAuthToken } from "@/lib/auth/session";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
}

const DEFAULT_SUGGESTIONS = [
  {
    icon: "🌸",
    label: "Cramp relief foods",
    prompt: "What foods help most with menstrual cramps?",
  },
  {
    icon: "🧘",
    label: "10-min back stretch",
    prompt: "Suggest a 10-min stretch for lower back tension",
  },
  {
    icon: "🏋️",
    label: "Luteal phase workouts",
    prompt: "Can I do heavy squats during my luteal phase?",
  },
  {
    icon: "💧",
    label: "Reduce bloating",
    prompt: "What helps reduce pre-period bloating?",
  },
];

/**
 * Lightweight inline Markdown renderer (bold, italic, inline code)
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded-md bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[11px] font-mono text-violet-500"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

/**
 * Clean ChatGPT / Claude-style Markdown block renderer for assistant replies
 */
function FormattedResponse({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushList = (keyPrefix: number) => {
    if (!listItems) return;
    if (listItems.type === "ul") {
      elements.push(
        <ul key={`list-${keyPrefix}`} className="my-2 space-y-1.5 pl-4">
          {listItems.items.map((item, idx) => (
            <li
              key={idx}
              className="relative pl-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)] before:absolute before:-left-3 before:top-2 before:h-1.5 before:w-1.5 before:rounded-full before:bg-violet-400/80"
            >
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`list-${keyPrefix}`} className="my-2 space-y-1.5 pl-5 list-decimal marker:text-violet-400 marker:font-semibold">
          {listItems.items.map((item, idx) => (
            <li key={idx} className="text-[13px] leading-relaxed text-[var(--text-secondary)] pl-1">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(idx);
      return;
    }

    // Headings (###, ##, #)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushList(idx);
      const level = headingMatch[1].length;
      elements.push(
        <h4
          key={`h-${idx}`}
          className={cn(
            "font-bold tracking-tight text-[var(--text-primary)] mt-3 mb-1 first:mt-0",
            level === 1 ? "text-sm" : "text-[13px]"
          )}
        >
          {renderInlineMarkdown(headingMatch[2])}
        </h4>
      );
      return;
    }

    // Unordered list (-, *, •)
    const ulMatch = line.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      if (listItems && listItems.type !== "ul") flushList(idx);
      if (!listItems) listItems = { type: "ul", items: [] };
      listItems.items.push(ulMatch[1]);
      return;
    }

    // Ordered list (1., 2.)
    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listItems && listItems.type !== "ol") flushList(idx);
      if (!listItems) listItems = { type: "ol", items: [] };
      listItems.items.push(olMatch[1]);
      return;
    }

    flushList(idx);
    elements.push(
      <p key={`p-${idx}`} className="text-[13px] leading-relaxed text-[var(--text-secondary)] my-1.5 first:mt-0 last:mb-0">
        {renderInlineMarkdown(line)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-0.5">{elements}</div>;
}

export function CareAIChatDrawer() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [userContext, setUserContext] = React.useState<{
    phase?: string;
    cycleDay?: number | string;
    partnerName?: string;
  }>({});

  React.useEffect(() => {
    periodApi
      .getPeriods()
      .then((res: PeriodsResponse) => {
        if (res?.active_summary) {
          const day =
            res.active_summary.current_cycle_day ??
            res.active_summary.cycle_day ??
            (res.active_summary.is_active ? "Day 1 (Period)" : "Cycle active");
          setUserContext({
            cycleDay: day,
            phase: res.active_summary.is_active ? "Menstrual" : "Active cycle",
          });
        }
      })
      .catch(() => {});
  }, []);

  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, loading]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = getAuthToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          messages: newMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          userContext,
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.reply) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to reach AI service right now. Please try again."
        );
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content:
          message && !message.includes("fetch")
            ? message
            : "I'm having a brief connection pause. Please try asking again in a moment!",
        time: "Now",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  return (
    <>
      {/* ── FLOATING TRIGGER PILL ─────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-20 right-4 z-40 sm:bottom-6 sm:right-6",
          "group flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--bg-card)]/90 backdrop-blur-xl px-4 py-2.5 shadow-xl transition-all duration-200 hover:scale-[1.03] hover:border-violet-500/40 cursor-pointer",
          isOpen && "hidden"
        )}
        aria-label="Open Care AI Companion"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 to-rose-500 text-white shadow-sm">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span className="text-xs font-bold text-[var(--text-primary)] tracking-tight">
          Care AI
        </span>
      </button>

      {/* ── SLIDE-OVER CHAT DRAWER (Claude / ChatGPT Minimalist Style) ── */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div className="relative flex h-full w-full max-w-[440px] flex-col border-l border-[var(--glass-border)] bg-[var(--bg-primary)] shadow-2xl animate-in slide-in-from-right duration-200">
            {/* Minimalist Top Bar */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--glass-border)] bg-[var(--bg-primary)]/95 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-rose-500 text-white shadow-xs">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                      UHC Care AI
                    </h3>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Online" />
                  </div>
                  <p className="text-[11px] text-[var(--text-tertiary)]">
                    Cycle, Nutrition & Fitness
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="New chat"
                    className="rounded-xl p-2 text-[var(--text-tertiary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <SquarePen className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close"
                  className="rounded-xl p-2 text-[var(--text-tertiary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages / Empty State */}
            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center px-2 py-8 space-y-6">
                  <div className="space-y-2">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600/15 to-rose-500/15 border border-violet-500/20 text-violet-500">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <h4 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                      How can I help today?
                    </h4>
                    <p className="text-xs text-[var(--text-tertiary)] max-w-xs mx-auto leading-relaxed">
                      Ask about your cycle phase, hormone-friendly meals, or gentle movement.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                    {DEFAULT_SUGGESTIONS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleSend(item.prompt)}
                        className="group rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-left transition-all hover:border-violet-500/40 hover:bg-[var(--bg-hover)] active:scale-[0.98] cursor-pointer"
                      >
                        <span className="text-base block mb-1">{item.icon}</span>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-[var(--text-tertiary)] line-clamp-1 mt-0.5">
                          {item.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === "user";
                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[var(--bg-secondary)] border border-[var(--glass-border)] px-4 py-2.5 text-[13px] leading-relaxed text-[var(--text-primary)]">
                          <p>{msg.content}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="group flex items-start gap-3">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-violet-600/20 to-rose-500/20 border border-violet-500/20 text-violet-400 mt-0.5">
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <FormattedResponse content={msg.content} />
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                            title="Copy response"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-500" />
                                <span className="text-emerald-500">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <span className="text-[10px] text-[var(--text-tertiary)]">
                            • {msg.time}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Smooth Claude/ChatGPT-style Thinking Indicator */}
              {loading && (
                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-violet-600/20 to-rose-500/20 border border-violet-500/20 text-violet-400">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  </div>
                  <div className="flex items-center gap-1.5 py-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-tertiary)] animate-bounce [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-tertiary)] animate-bounce [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-tertiary)] animate-bounce" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer Input (ChatGPT / Claude floating pill container) */}
            <div className="p-3.5 bg-[var(--bg-primary)]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)] px-3.5 py-2 shadow-sm focus-within:border-violet-500/50 focus-within:ring-2 focus-within:ring-violet-500/15 transition-all"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Message Care AI..."
                  disabled={loading}
                  className="flex-1 bg-transparent py-1 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--text-primary)] text-[var(--bg-primary)] transition hover:opacity-90 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                </button>
              </form>
              <p className="mt-2 text-center text-[10px] text-[var(--text-tertiary)]">
                Wellness companion guidance only • Not medical advice
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
