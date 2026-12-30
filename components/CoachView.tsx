"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { BiometricStats, ChatMessage, UserProfile } from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import {
  Activity,
  Bot,
  Calendar,
  Dumbbell,
  Flame,
  Send,
  Trash2,
  User,
  Utensils,
} from "lucide-react";

interface CoachViewProps {
  profile: UserProfile;
  stats: BiometricStats;
  messages: ChatMessage[];
  loading: boolean;
  streakDays: number;
  onSendMessage: (text: string) => void;
  onClearChat: () => Promise<void>;
}

function renderFormattedText(content: string) {
  return content.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function CoachView({
  profile,
  stats,
  messages,
  loading,
  streakDays,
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

  const topicPresets = [
    {
      label: "4-Day Push / Pull / Legs Split",
      prompt: `Build a 4-day Push/Pull/Legs or Upper/Lower split tailored to my ${profile.fitnessGoal} goal at ${profile.weightKg} kg.`,
      icon: Dumbbell,
    },
    {
      label: `Custom Meal Plan (${stats.targetCalories} kcal)`,
      prompt: `Design a full-day meal plan hitting ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein for a ${profile.dietaryPreference} diet.`,
      icon: Utensils,
    },
    {
      label: "Analyze Weekly Progress",
      prompt: `Analyze my current metrics (${profile.weightKg} kg, ${stats.bodyFatPct}% body fat, BMI ${stats.bmi}) and recommend adjustments toward ${profile.targetWeightKg} kg.`,
      icon: Calendar,
    },
    {
      label: "Recovery & Hydration Guide",
      prompt: `Give me practical sleep, recovery, and hydration tips for ${stats.waterLiters} L/day and ${profile.activityLevel} training.`,
      icon: Flame,
    },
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

  const energyDelta = stats.targetCalories - stats.tdee;

  return (
    <div className="h-full max-w-5xl mx-auto w-full px-4 sm:px-6 pt-4 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4 overflow-hidden">
      {/* Desktop Coaching Sidebar */}
      <aside className="hidden lg:flex flex-col gap-4 pb-4 overflow-y-auto">
        <Card padding="sm" className="space-y-2 tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-900 dark:text-white">
              {profile.name}
            </span>
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Active profile
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {profile.age} yrs · {profile.heightCm} cm · {profile.weightKg} kg →{" "}
            {profile.targetWeightKg} kg
          </p>
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-zinc-600 dark:text-zinc-400 block">
                Target
              </span>
              <span className="font-semibold text-zinc-900 dark:text-white">
                {stats.targetCalories} kcal
              </span>
            </div>
            <div>
              <span className="text-zinc-600 dark:text-zinc-400 block">
                Protein
              </span>
              <span className="font-semibold text-zinc-900 dark:text-white">
                {stats.macros.proteinGrams} g
              </span>
            </div>
          </div>
        </Card>

        <Card padding="sm" className="space-y-2">
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
            Coaching topics
          </h3>
          <div className="space-y-1.5">
            {topicPresets.map((preset) => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={loading}
                  onClick={() => onSendMessage(preset.prompt)}
                  className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-left text-xs text-zinc-800 dark:text-zinc-200 flex items-center gap-2 transition cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card padding="sm" className="space-y-2 tabular-nums">
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
            Insights
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
              <span className="text-zinc-600 dark:text-zinc-400 block">
                Daily balance
              </span>
              <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
                {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
              <span className="text-zinc-600 dark:text-zinc-400 block">
                Streak
              </span>
              <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
                {streakDays} {streakDays === 1 ? "day" : "days"}
              </span>
            </div>
          </div>
        </Card>
      </aside>

      {/* Main Chat Pane */}
      <div className="flex flex-col h-full overflow-hidden">
        {/* Context & Clear Bar */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums flex-shrink-0 shadow-sm dark:shadow-none">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-zinc-700 dark:text-zinc-300">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              Context:
            </span>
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
                <span className="text-xs text-zinc-700 dark:text-zinc-300">
                  Clear chat?
                </span>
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
                <div className="w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center flex-shrink-0 text-emerald-600 dark:text-emerald-400 shadow-sm dark:shadow-none">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === "user"
                    ? "bg-emerald-600 text-white rounded-br-sm"
                    : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 rounded-bl-sm shadow-sm dark:shadow-none"
                }`}
              >
                {renderFormattedText(m.content)}
              </div>
              {m.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center flex-shrink-0 text-zinc-700 dark:text-zinc-300 shadow-sm dark:shadow-none">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center text-zinc-600 dark:text-zinc-300 text-xs">
              <div className="w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Activity className="w-4 h-4 animate-spin" />
              </div>
              <span>Thinking...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Fixed Bottom Area: 3 Suggested Chips + Input */}
        <div className="flex-shrink-0 pt-2 pb-20 md:pb-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] space-y-2">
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
                className="h-8 px-3 rounded-full bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700 text-xs text-zinc-800 dark:text-zinc-200 whitespace-nowrap transition cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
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
              className="flex-1 h-10 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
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
    </div>
  );
}
