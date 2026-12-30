"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  BiometricStats,
  ChatMessage,
  ProgressSummary,
  UserProfile,
} from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import {
  Activity,
  Bot,
  Calendar,
  Check,
  Clock,
  Copy,
  Droplet,
  Dumbbell,
  Flame,
  Lightbulb,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Sparkles,
  Trash2,
  User,
  Utensils,
  X,
} from "lucide-react";

interface CoachViewProps {
  profile: UserProfile;
  stats: BiometricStats;
  summary: ProgressSummary;
  messages: ChatMessage[];
  loading: boolean;
  streakDays: number;
  onSendMessage: (text: string) => void;
  onClearChat: () => Promise<void>;
  onGoToDailyProgress: () => void;
}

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

        // Day cards (e.g. "Day 1: Push..." or "**Day 1:** ...")
        const cleanNoBold = line.replace(/\*\*/g, "");
        if (/^Day\s+\d+[:\-]/i.test(cleanNoBold)) {
          return (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex items-start gap-2"
            >
              <Dumbbell className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-zinc-900 dark:text-zinc-100">
                {renderInlineBold(line)}
              </div>
            </div>
          );
        }

        // Coach Tip callout
        if (/^Coach Tip[:\-]/i.test(cleanNoBold)) {
          return (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700/60 flex items-start gap-2 text-emerald-900 dark:text-emerald-200"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm">{renderInlineBold(line)}</div>
            </div>
          );
        }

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

function formatMessageTime(iso?: string): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Today";
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CoachView({
  profile,
  stats,
  summary,
  messages,
  loading,
  streakDays,
  onSendMessage,
  onClearChat,
  onGoToDailyProgress,
}: CoachViewProps) {
  const [input, setInput] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [appliedIdx, setAppliedIdx] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gymbot_coach_sidebar_open");
      if (saved === "false") setSidebarOpen(false);
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const toggleDesktopSidebar = () => {
    const next = !sidebarOpen;
    setSidebarOpen(next);
    try {
      localStorage.setItem("gymbot_coach_sidebar_open", String(next));
    } catch {
      // Ignore
    }
  };

  const suggestedQuestions = [
    "Build a 4-day training split",
    `Suggest ${stats.targetCalories} kcal meals`,
    "Review my weekly progress",
  ];

  const topicPresets = [
    {
      label: "4-Day Push/Pull/Legs Split",
      subtitle: "Hypertrophy & lean muscle preservation",
      prompt: `Build a structured 4-day Push/Pull/Legs split tailored to my ${stats.adaptivePhase} phase at ${profile.weightKg} kg and ${stats.targetCalories} kcal.`,
      icon: Dumbbell,
    },
    {
      label: `Curate Meals (${stats.targetCalories} kcal)`,
      subtitle: `${stats.macros.proteinGrams}g protein · ${profile.dietaryPreference.replace("_", "-")} plan`,
      prompt: `Design a 1-day meal plan hitting ${stats.targetCalories} kcal and ${stats.macros.proteinGrams}g protein for a ${profile.dietaryPreference} diet.`,
      icon: Utensils,
    },
    {
      label: "Analyze Weekly Progress",
      subtitle: `${summary.totalCheckIns} check-ins logged`,
      prompt: `Analyze my current metrics (${profile.weightKg} kg, ${stats.bodyFatPct}% body fat, BMI ${stats.bmi}) and recommend adjustments toward ${profile.targetWeightKg} kg.`,
      icon: Calendar,
    },
    {
      label: "Recovery & Hydration Guide",
      subtitle: `Target ${stats.waterLiters} L/day · Sleep`,
      prompt: `Give me practical sleep, recovery, and hydration tips for ${stats.waterLiters} L/day and ${profile.activityLevel} training.`,
      icon: Droplet,
    },
    {
      label: "HIIT & Cardio Recommendations",
      subtitle: "Zone 2 conditioning & heart health",
      prompt: `Recommend safe HIIT or Zone 2 cardio sessions that complement my ${stats.adaptivePhase} phase.`,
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
      // Ignore
    }
  };

  const handleApplyWorkout = (idx: number, content: string) => {
    const dayMatches = content
      .split("\n")
      .map((l) => l.trim().replace(/\*\*/g, ""))
      .filter((l) => /^Day\s+\d+[:\-]/i.test(l) || /^[-*]\s+/.test(l))
      .slice(0, 4);

    if (dayMatches.length > 0) {
      const todayKey = new Date().toISOString().slice(0, 10);
      const workoutStorageKey = `gymbot_workout_${profile.userId}_${todayKey}`;
      const mapped = dayMatches.map((line, i) => ({
        id: `coach-ex-${Date.now()}-${i}`,
        name: line.replace(/^[-*]\s+/, "").slice(0, 48),
        prescription: "From AI Coach plan",
        status: i === 0 ? "in_progress" : "upcoming",
      }));
      try {
        localStorage.setItem(workoutStorageKey, JSON.stringify(mapped));
      } catch {
        // Ignore
      }
    }
    setAppliedIdx(idx);
    setTimeout(() => setAppliedIdx(null), 2000);
    onGoToDailyProgress();
  };

  const energyDelta = stats.targetCalories - stats.tdee;
  const weightDeltaToGoal =
    Math.round((profile.targetWeightKg - profile.weightKg) * 10) / 10;

  const sidebarContent = (
    <div className="flex flex-col gap-3.5">
      {/* Coach Studio Banner */}
      <div className="relative rounded-xl overflow-hidden border border-emerald-400/30 bg-zinc-900">
        <img
          src="/images/coach-studio.jpg"
          alt=""
          className="w-full h-24 object-cover opacity-85"
        />
        <div className="p-3 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent">
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <span>Gymbot AI Coach</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
            <span>Online · Active {stats.adaptivePhase}</span>
          </div>
        </div>
      </div>

      {/* Live Profile & Calibration Card */}
      <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs tabular-nums">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-semibold flex items-center justify-center flex-shrink-0">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-zinc-900 dark:text-white truncate">
              {profile.name} · {profile.age} yrs · {profile.heightCm} cm
            </div>
            <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
              {profile.weightKg} kg → {profile.targetWeightKg} kg (
              {weightDeltaToGoal >= 0
                ? `+${weightDeltaToGoal}`
                : weightDeltaToGoal}{" "}
              kg)
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-400">
            <span>Goal completion</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {summary.totalCheckIns >= 2
                ? `${summary.goalCompletionPct}%`
                : "Baseline"}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              style={{
                width: `${
                  summary.totalCheckIns >= 2 ? summary.goalCompletionPct : 10
                }%`,
              }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
          <div className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            BF: <strong>{stats.bodyFatPct}%</strong>
          </div>
          <div className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            BMI: <strong>{stats.bmi}</strong>
          </div>
          <div className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <strong>{stats.targetCalories}</strong> kcal
          </div>
          <div className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <strong>{stats.macros.proteinGrams}g</strong> protein
          </div>
        </div>
      </div>

      {/* Coach Specialized Topics */}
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
                onClick={() => {
                  onSendMessage(preset.prompt);
                  setMobileDrawerOpen(false);
                }}
                className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 hover:border-emerald-400 dark:hover:border-emerald-500/40 text-left flex items-center gap-2.5 transition cursor-pointer disabled:opacity-50"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {preset.label}
                  </div>
                  <div className="text-[10px] text-zinc-600 dark:text-zinc-400 truncate">
                    {preset.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Coaching Insights */}
      <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 tabular-nums text-xs">
        <h3 className="text-xs font-semibold text-zinc-900 dark:text-white">
          Coaching Insights
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
            <span className="text-zinc-600 dark:text-zinc-400 block text-[10px]">
              Daily Balance
            </span>
            <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
              {energyDelta > 0 ? `+${energyDelta}` : energyDelta} kcal
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
            <span className="text-zinc-600 dark:text-zinc-400 block text-[10px]">
              Hydration Goal
            </span>
            <span className="font-semibold text-zinc-900 dark:text-white mt-0.5 block">
              {stats.waterLiters} L/day
            </span>
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <span className="text-zinc-600 dark:text-zinc-400 text-[11px]">
            Check-in Streak
          </span>
          <span className="font-semibold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> {streakDays}{" "}
            {streakDays === 1 ? "Day" : "Days"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`h-full max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4 pb-20 md:pb-4 grid grid-cols-1 gap-4 overflow-hidden ${
        sidebarOpen ? "lg:grid-cols-[310px_1fr]" : "lg:grid-cols-1"
      }`}
    >
      {/* Desktop Collapsible Sidebar */}
      {sidebarOpen && (
        <aside className="hidden lg:flex flex-col h-full overflow-hidden">
          <Card padding="sm" className="h-full overflow-y-auto">
            {sidebarContent}
          </Card>
        </aside>
      )}

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] h-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 p-4 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Coach Sidebar
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close coach sidebar"
                className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Chat Container Card */}
      <Card
        padding="none"
        className="flex flex-col h-full overflow-hidden relative"
      >
        {/* Subtle Kinetic Waveform Watermark Background */}
        <img
          src="/images/coach-wave.jpg"
          alt=""
          className="pointer-events-none hidden dark:block absolute right-0 bottom-20 w-72 h-64 object-cover opacity-20 select-none"
        />

        {/* Chat Header */}
        <div className="relative z-10 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums flex-shrink-0 bg-white/80 dark:bg-zinc-900/80 backdrop-blur">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Desktop Sidebar Collapse Toggle */}
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-emerald-400 transition cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open coach sidebar"
              className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                Chatting with Gymbot Coach
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                {stats.adaptivePhase} · {stats.targetCalories} kcal ·{" "}
                {profile.weightKg} kg
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              title="Today's chat history stays saved for a rolling 24-hour window"
              className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium"
            >
              <Clock className="w-3 h-3" /> Saved for 24h
            </span>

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
              <div className="flex items-center gap-1.5">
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
        <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div
              key={m.id || i}
              className={`flex gap-3 ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 text-emerald-600 dark:text-emerald-400">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className="max-w-[85%] space-y-1">
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed space-y-2 ${
                    m.role === "user"
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : "bg-zinc-50/95 dark:bg-[#09090b]/90 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100 rounded-bl-sm"
                  }`}
                >
                  {renderFormattedMessage(m.content)}

                  {m.role === "assistant" && i > 0 && (
                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-2">
                      {/Day\s+\d+|sets|workout/i.test(m.content) && (
                        <button
                          type="button"
                          onClick={() => handleApplyWorkout(i, m.content)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition cursor-pointer"
                        >
                          {appliedIdx === i ? (
                            <>
                              <Check className="w-3 h-3" /> Applied!
                            </>
                          ) : (
                            <>
                              <Dumbbell className="w-3 h-3" /> Apply to Workout Plan
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(i, m.content)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-emerald-400 transition cursor-pointer"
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

                <div
                  className={`text-[10px] text-zinc-500 dark:text-zinc-500 px-1 tabular-nums ${
                    m.role === "user" ? "text-right" : "text-left"
                  }`}
                >
                  {formatMessageTime(m.createdAt)}
                </div>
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

        {/* Fixed Bottom Area */}
        <div className="relative z-10 flex-shrink-0 p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#09090b]/90 backdrop-blur space-y-2.5">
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
                className="h-8 px-3 rounded-full bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-800 hover:border-emerald-400 dark:hover:border-emerald-500/40 text-xs text-zinc-800 dark:text-zinc-200 whitespace-nowrap transition cursor-pointer disabled:opacity-50"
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
              placeholder={`Message Gymbot AI Coach (${stats.targetCalories} kcal · ${stats.adaptivePhase})...`}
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
