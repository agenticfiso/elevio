"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Send, ArrowLeft, Bot, User } from "lucide-react";
import { ChatMessage } from "@/types";

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const memberId =
    typeof window !== "undefined"
      ? localStorage.getItem(`member_${groupId}`) || ""
      : "";

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load initial greeting
  useEffect(() => {
    if (!memberId || !groupId) return;

    async function loadGreeting() {
      try {
        const res = await fetch(
          `/api/chat?groupId=${groupId}&memberId=${memberId}`
        );
        const data = await res.json();
        if (res.ok) {
          setMessages([data.message]);
          setCompleted(data.completed || false);
        }
      } catch {
        // ignore
      }
    }

    loadGreeting();
  }, [groupId, memberId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending || completed) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      memberId,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          memberId,
          message: userMessage.content,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, data.message]);
        if (data.preferencesCollected) {
          setCompleted(true);
        }
      }
    } catch {
      // ignore
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  // Render markdown-like formatting
  function renderContent(content: string) {
    return content.split("\n").map((line, i) => {
      // Bold
      const formatted = line.replace(
        /\*\*(.*?)\*\*/g,
        '<strong class="font-semibold">$1</strong>'
      );
      // Italic
      const withItalic = formatted.replace(
        /_(.*?)_/g,
        '<em class="text-slate-500 italic">$1</em>'
      );

      return (
        <p
          key={i}
          className={line === "" ? "h-3" : ""}
          dangerouslySetInnerHTML={{ __html: withItalic }}
        />
      );
    });
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 shrink-0">
        <button
          onClick={() => router.push(`/group/${groupId}`)}
          className="p-2 hover:bg-slate-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
          <Bot className="w-5 h-5 text-indigo-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">KI-Reiseassistent</p>
          <p className="text-xs text-slate-500">
            {completed ? "Abgeschlossen" : "Online"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-bubble flex gap-3 ${
              msg.role === "user" ? "flex-row-reverse" : ""
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === "assistant"
                  ? "bg-indigo-100 text-indigo-600"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              {msg.role === "assistant" ? (
                <Bot className="w-4 h-4" />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "assistant"
                  ? "bg-white border border-slate-200 text-slate-800"
                  : "bg-indigo-600 text-white"
              }`}
            >
              {renderContent(msg.content)}
            </div>
          </div>
        ))}

        {sending && (
          <div className="chat-bubble flex gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:0.1s]" />
                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-slate-200 px-4 py-3 shrink-0">
        {completed ? (
          <div className="text-center py-2">
            <p className="text-sm text-slate-500 mb-2">
              Deine Angaben wurden gespeichert!
            </p>
            <button
              onClick={() => router.push(`/group/${groupId}`)}
              className="text-sm text-indigo-600 font-medium hover:text-indigo-700"
            >
              Zurück zur Gruppenübersicht
            </button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nachricht eingeben..."
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition text-sm"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
