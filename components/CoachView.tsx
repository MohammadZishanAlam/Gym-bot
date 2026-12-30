"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { BiometricStats, ChatMessage, UserProfile } from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import {
  Activity,
  Bot,
  Calendar,
  Check,
  Copy,
  Droplet,
  Dumbbell,
  Flame,
  Send,
  Sparkles,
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

const GOAL_PHASE_LABELS: Record<UserProfile["fitnessGoal"], string> = {
  fat_loss: "Fat Loss Phase",
  muscle_gain: "Muscle Gain Phase",
  maintenance: "Maintenance Phase",
  endurance: "Endurance Phase",
};

function renderInlineBold(line: string) {
  return line.split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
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

function renderFormattedMessage(content: string) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith("### ") || line.startsWith("## ")) {
          const clean = line.replace(/^#{2,3}\s+/, "");
          return (
            <div
              key={idx}
              className="font-semibold text-zinc-900 dark:text-white pt-1"
            >
              {renderInlineBold(clean)}
            </div>
          );
        }

        if (/^[-*]\s+/.test(line)) {
          const clean = line.replace(/^[-*]\s+/, "");
          return (
            <div
              key={idx}
              className="flex items-start gap-2 pl-2 border-l-2 border-emerald-500/50 py-0.5"
            >
              <span>{renderInlineBold(clean)}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(rawLine)}</p>;
      })}
    </div>
  );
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
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Concise chips so all 3 fit cleanly without horizontal clipping
  const suggestedQuestions = [
    "Build a 4-day training split",
    `Suggest a ${stats.targetCalories} kcal meal plan`,
    "Review my weekly progress",
  ];

  const topicPresets = [
    {
      label: "4-Day Push/Pull/Legs Split",
      prompt: `Build a structured 4-day Push/Pull/Legs split tailored to my ${profile.fitnessGoal} goal at ${profile.weightKg} kg and ${stats.targetCalories} kcal.`,
      icon: Dumbbell,
    },
    {
      label: `Custom Meal Plan (${stats.targetCalories} kcal)`,
      prompt: `Design a realistic 1-day meal plan hitting ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein for a ${profile.dietaryPreference} diet.`,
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
      icon: Droplet,
    },
    {
      label: "HIIT & Cardio Recommendations",
      prompt: `Recommend safe HIIT or Zone 2 cardio sessions that complement my ${profile.fitnessGoal} plan.`,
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

  const handleCopy = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const energyDelta = stats.targetCalories - stats.tdee;
  const weightDeltaToGoal =
    Math.round((profile.targetWeightKg - profile.weightKg) * 10) / 10;

  return (
    <div className="h-full max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4 pb-20 md:pb-4 grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-4 overflow-hidden">
      {/* Desktop Coaching Sidebar matching AI Coach mockup */}
      <aside className="hidden lg:flex flex-col h-full overflow-hidden">
        <Card padding="md" className="h-full flex flex-col gap-4 overflow-y-auto">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <span>Gymbot AI Coach</span>
              <Sparkles className="w-4 h-4 text-amber-500" />
            </h2>
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              <span>
                Online · Active {GOAL_PHASE_LABELS[profile.fitnessGoal]}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-1.5 text-xs tabular-nums">
            <div className="font-semibold text-zinc-900 dark:text-white">
              {profile.name} · {profile.age} yrs · {profile.heightCm} cm
            </div>
            <div className="text-zinc-700 dark:text-zinc-300">
              Current: {profile.weightKg} kg → Target: {profile.targetWeightKg}{" "}
              kg ({weightDeltaToGoal >= 0 ? `+${weightDeltaToGoal}` : weightDeltaToGoal}{" "}
              kg)
            </div>
            <div className="text-zinc-600 dark:text-zinc-400">
              {stats.bodyFatPct}% Body Fat · BMI {stats.bmi}
            </div>
            <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium">
              Daily Target: {stats.targetCalories} kcal ·{" "}
              {stats.macros.proteinGrams}g Protein
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Coach Specialized Topics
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
                    className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-400 dark:hover:border-emerald-500/40 text-left text-xs text-zinc-800 dark:text-zinc-200 flex items-center gap-2.5 transition cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                    <span className="truncate font-medium">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 mt-auto pt-2 border-t border-zinc-200 dark:border-zinc-800 tabular-nums">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
              Coaching Insights
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-600 dark:text-zinc-400 block text-[11px]">
                  Daily Balance
                </span>
                <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
                  {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal/day
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-600 dark:text-zinc-400 block text-[11px]">
                  Protein Goal
                </span>
                <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
                  {stats.macros.proteinGrams} g/day
                </span>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs">
              <span className="text-zinc-600 dark:text-zinc-400 block text-[11px]">
                Recent Milestone
              </span>
              <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
                {streakDays > 0
                  ? `${streakDays}-day check-in streak!`
                  : "Log today's check-in to start a streak"}
              </span>
            </div>
          </div>
        </Card>
      </aside>

      {/* Main Chat Container Card matching AI Coach mockup */}
      <Card padding="none" className="flex flex-col h-full overflow-hidden">
        {/* Chat Header */}
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums flex-shrink-0">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-white">
              Chatting with Gymbot Coach
            </div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              Context: {GOAL_PHASE_LABELS[profile.fitnessGoal]} ·{" "}
              {stats.targetCalories} kcal target · {profile.weightKg} kg
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!confirmClear ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmClear(true)}
                aria-label="Clear chat history"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear chat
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
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div
              key={m.id || i}
              className={`flex gap-3 ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center flex-shrink-0 text-emerald-600 dark:text-emerald-400">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm leading-relaxed space-y-2 ${
                  m.role === "user"
                    ? "bg-emerald-600 text-white rounded-br-sm"
                    : "bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 rounded-bl-sm"
                }`}
              >
                {renderFormattedMessage(m.content)}

                {m.role === "assistant" && i > 0 && (
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(i, m.content)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-emerald-400 transition cursor-pointer"
                    >
                      {copiedIdx === i ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy response
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
              {m.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center flex-shrink-0 text-zinc-700 dark:text-zinc-300">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center text-zinc-600 dark:text-zinc-300 text-xs">
              <div className="w-8 h-8 rounded-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Activity className="w-4 h-4 animate-spin" />
              </div>
              <span>Thinking...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Fixed Bottom Area: 3 Suggested Chips (wrap cleanly) + Input */}
        <div className="flex-shrink-0 p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#09090b]/70 space-y-2.5">
          <div
            className="flex flex-wrap gap-2"
            aria-label="Suggested questions"
          >
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(q)}
                className="h-8 px-3 rounded-full bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-800 hover:border-emerald-400 dark:hover:border-emerald-500/40 text-xs text-zinc-800 dark:text-zinc-200 whitespace-nowrap transition cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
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
              placeholder={`Message Gymbot AI Coach... ask anything about training, meals (${stats.targetCalories} kcal), or check-ins`}
              className="flex-1 h-10 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              <span className="hidden sm:inline">Send</span>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
