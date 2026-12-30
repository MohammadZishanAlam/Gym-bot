"use client";

import { useEffect, useRef, useState } from "react";
import { BiometricStats, ChatMessage, UserProfile } from "../types/fitness";
import { Button } from "./ui/Button";
import { Activity, Bot, Send, Trash2, User } from "lucide-react";

interface CoachViewProps {
  profile: UserProfile;
  stats: BiometricStats;
  messages: ChatMessage[];
  loading: boolean;
  onSendMessage: (text: string) => void;
  onClearChat: () => Promise<void>;
}

export default function CoachView({
  profile,
  stats,
  messages,
  loading,
  onSendMessage,
  onClearChat,
}: CoachViewProps) {
  const [input, setInput] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const suggestedQuestions = [
    "Build a 4-day workout split for my goal",
    `Plan meals for ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein`,
    "How should I adjust my routine this week?",
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    onSendMessage(text);
  };

  const handleConfirmClear = async () => {
    if (clearing) return;
    setClearing(true);
    try {
      await onClearChat();
      setConfirmClear(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto w-full px-4 sm:px-6 pt-4">
      {/* Context & Clear Bar */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums flex-shrink-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-zinc-300">
          <span className="text-emerald-400 font-medium">Context:</span>
          <span>{profile.name}</span>
          <span className="text-zinc-400">·</span>
          <span>{profile.weightKg} kg</span>
          <span className="text-zinc-400">·</span>
          <span>Body fat {stats.bodyFatPct}%</span>
          <span className="text-zinc-400">·</span>
          <span>Target {stats.targetCalories} kcal</span>
          <span className="text-zinc-400">·</span>
          <span>Protein {stats.macros.proteinGrams} g</span>
        </div>

        <div className="flex items-center gap-2">
          {!confirmClear ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmClear(true)}
              aria-label="Clear chat history"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-300">Clear chat?</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmClear(false)}
                disabled={clearing}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmClear}
                disabled={clearing}
              >
                {clearing ? "Clearing..." : "Confirm"}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Messages */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4">
        {messages.map((m, i) => (
          <div
            key={m.id || i}
            className={`flex gap-3 ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {m.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0 text-emerald-400">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === "user"
                  ? "bg-emerald-600 text-white rounded-br-sm"
                  : "bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-bl-sm"
              }`}
            >
              {m.content}
            </div>
            {m.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0 text-zinc-300">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 items-center text-zinc-300 text-xs">
            <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400">
              <Activity className="w-4 h-4 animate-spin" />
            </div>
            <span>Thinking...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Fixed Bottom Area: 3 Suggested Chips + Input */}
      <div className="flex-shrink-0 pt-2 pb-20 md:pb-4 border-t border-zinc-800 bg-[#09090b] space-y-2">
        <div
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Suggested questions"
        >
          {suggestedQuestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => onSendMessage(q)}
              className="h-8 px-3 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-200 whitespace-nowrap transition cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            aria-label="Message Gymbot coach"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about workouts, meals (${stats.targetCalories} kcal), or progress...`}
            className="flex-1 h-10 bg-zinc-900 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={loading || !input.trim()}
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
