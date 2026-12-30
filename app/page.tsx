"use client";

import { useState, useRef, useEffect } from "react";
import { ChatMessage, UserSessionPayload } from "../types/fitness";
import AuthScreen from "../components/AuthScreen";
import FitnessDashboard from "../components/FitnessDashboard";
import ProgressReport from "../components/ProgressReport";
import EditProfileModal, { EditProfileInput } from "../components/EditProfileModal";
import {
  Activity,
  Bot,
  Dumbbell,
  Edit3,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Phone,
  Send,
  Settings,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";

type ActiveTab = "dashboard" | "report" | "chat" | "settings";

export default function Home() {
  const [session, setSession] = useState<UserSessionPayload | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/me")
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as UserSessionPayload;
      })
      .then((data) => {
        if (active && data) {
          setSession(data);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [session?.chatMessages, chatLoading, activeTab]);

  const handleSaveProfile = async (updates: EditProfileInput) => {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to update profile.");
    }
    setSession(data as UserSessionPayload);
  };

  const handleLogCheckIn = async (payload: {
    weightKg: number;
    recordedAt?: string;
    neckCm?: number | null;
    waistCm?: number | null;
    hipCm?: number | null;
    caloriesLogged?: number | null;
    workoutDone: boolean;
    notes?: string;
  }) => {
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to log check-in.");
    }
    setSession(data as UserSessionPayload);
  };

  const handleQuickWeightUpdate = async (newWeightKg: number) => {
    await handleLogCheckIn({
      weightKg: newWeightKg,
      workoutDone: false,
      notes: "Quick weight update",
    });
  };

  const handleDeleteEntry = async (entryId: string) => {
    const res = await fetch(`/api/progress?id=${encodeURIComponent(entryId)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) {
      setSession(data as UserSessionPayload);
    }
  };

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || chatLoading || !session) return;

    const userMessage: ChatMessage = { role: "user", content: textToSend.trim() };
    const optimisticMessages = [...session.chatMessages, userMessage];

    setSession({
      ...session,
      chatMessages: optimisticMessages,
    });
    setInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage.content }),
      });

      const data = await res.json().catch(() => ({
        error: `Server returned HTTP ${res.status}`,
      }));

      if (res.ok && data.content) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                chatMessages: [
                  ...optimisticMessages,
                  { role: "assistant", content: data.content },
                ],
              }
            : prev
        );
      } else {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                chatMessages: [
                  ...optimisticMessages,
                  {
                    role: "assistant",
                    content: data.error || "Unable to reach the coach service.",
                  },
                ],
              }
            : prev
        );
      }
    } catch (err) {
      setSession((prev) =>
        prev
          ? {
              ...prev,
              chatMessages: [
                ...optimisticMessages,
                {
                  role: "assistant",
                  content:
                    err instanceof Error ? err.message : "Network error.",
                },
              ],
            }
          : prev
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleAskAIFromDashboard = (prompt: string) => {
    setActiveTab("chat");
    sendMessage(prompt);
  };

  const handleAskAIProgressReview = () => {
    if (!session) return;
    const { progressSummary: s, profile, stats } = session;
    setActiveTab("chat");
    sendMessage(
      `Review my progress: started at ${s.startWeightKg} kg, currently ${s.currentWeightKg} kg (${
        s.weightDeltaKg >= 0 ? "+" : ""
      }${s.weightDeltaKg} kg across ${s.totalCheckIns} check-ins, ${
        s.workoutsCompleted
      } workouts logged). Target weight is ${profile.targetWeightKg} kg; current BMI ${
        stats.bmi
      }, body fat ${stats.bodyFatPct}%. What should I adjust next?`
    );
  };

  const handleClearChat = async () => {
    if (!session) return;
    const res = await fetch("/api/chat", { method: "DELETE" });
    if (res.ok) {
      setSession({
        ...session,
        chatMessages: [
          {
            role: "assistant",
            content: `Conversation cleared, ${session.profile.name}. Your saved metrics and progress logs are unchanged.`,
          },
        ],
      });
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setSession(null);
    setActiveTab("dashboard");
  };

  if (isCheckingAuth) {
    return (
      <div className="h-screen bg-[#09090b] flex items-center justify-center text-zinc-400 text-sm">
        <Activity className="w-4 h-4 animate-spin mr-2 text-emerald-400" /> Loading session...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onAuthenticated={(data) => setSession(data)} />;
  }

  const { profile, stats, progressLogs, progressSummary, chatMessages } =
    session;

  return (
    <div className="flex flex-col h-screen bg-[#09090b] text-zinc-100">
      {/* Top Bar */}
      <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur sticky top-0 z-30 print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <Dumbbell className="w-4 h-4" />
          </div>
          <span className="font-semibold text-sm sm:text-base text-white tracking-tight">
            Gymbot
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          {[
            { id: "dashboard", label: "Overview", icon: LayoutDashboard },
            { id: "report", label: "Progress", icon: TrendingUp },
            { id: "chat", label: "Coach", icon: MessageSquare },
            { id: "settings", label: "Account", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-zinc-800 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Pill & Sign Out */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="hidden md:flex items-center gap-2 pl-1.5 pr-3 py-1 bg-zinc-900 hover:bg-zinc-800 rounded-full border border-zinc-800 transition text-xs cursor-pointer"
          >
            <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white text-[10px] font-semibold">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-zinc-200 font-medium">{profile.name}</span>
            <span className="text-zinc-400 text-[11px] tabular-nums">
              {profile.weightKg} kg
            </span>
          </button>
          <button
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-red-300 rounded-xl border border-zinc-800 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden relative">
        {activeTab === "dashboard" && (
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            <FitnessDashboard
              profile={profile}
              stats={stats}
              onEditProfile={() => setIsEditModalOpen(true)}
              onQuickWeightUpdate={handleQuickWeightUpdate}
              onAskAI={handleAskAIFromDashboard}
              onOpenReport={() => setActiveTab("report")}
            />
          </div>
        )}

        {activeTab === "report" && (
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            <ProgressReport
              profile={profile}
              stats={stats}
              entries={progressLogs}
              summary={progressSummary}
              onLogCheckIn={handleLogCheckIn}
              onDeleteEntry={handleDeleteEntry}
              onAskAIProgress={handleAskAIProgressReview}
            />
          </div>
        )}

        {activeTab === "chat" && (
          <div className="flex flex-col h-full">
            <div className="bg-zinc-950 border-b border-zinc-800 px-4 sm:px-6 py-2 flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-emerald-400 font-medium">Context:</span>
                <span>{profile.name}</span>
                <span>·</span>
                <span>{profile.weightKg} kg</span>
                <span>·</span>
                <span>Body fat {stats.bodyFatPct}%</span>
                <span>·</span>
                <span>Target {stats.targetCalories} kcal</span>
                <span>·</span>
                <span>Protein {stats.macros.proteinGrams} g</span>
              </div>
              <button
                onClick={handleClearChat}
                className="text-zinc-400 hover:text-red-300 font-medium inline-flex items-center gap-1 flex-shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            </div>

            <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 max-w-3xl w-full mx-auto">
              {chatMessages.map((m, i) => (
                <div
                  key={m.id || i}
                  className={`flex gap-3 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center flex-shrink-0 text-emerald-400">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div
                    className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm whitespace-pre-wrap leading-relaxed ${
                      m.role === "user"
                        ? "bg-emerald-600 text-white rounded-br-sm"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === "user" && (
                    <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center flex-shrink-0 text-zinc-300">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="flex gap-3 items-center text-zinc-400 text-xs">
                  <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400">
                    <Activity className="w-3.5 h-3.5 animate-spin" />
                  </div>
                  <span>Thinking...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </main>

            <footer className="p-4 border-t border-zinc-800 bg-zinc-950">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="max-w-3xl mx-auto flex gap-2"
              >
                <input
                  aria-label="Message Gymbot coach"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask about workouts, meals (${stats.targetCalories} kcal), or progress...`}
                  className="flex-1 h-10 bg-zinc-900 border border-zinc-800 rounded-xl px-4 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !input.trim()}
                  aria-label="Send message"
                  className="h-10 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-medium rounded-xl text-sm flex items-center gap-2 transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </footer>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="h-full overflow-y-auto p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-base font-semibold text-white">
                Account & Profile
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Your profile and check-in history sync across any device you sign into.
              </p>

              <div className="mt-5 space-y-4">
                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-white">
                      {profile.name}
                    </h4>
                    <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-emerald-400" />{" "}
                      {profile.phoneNumber}
                      {profile.username && (
                        <span className="text-zinc-300 font-mono">
                          · @{profile.username}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                      {profile.gender === "male" ? "Male" : "Female"} · {profile.age} yrs (DOB {profile.dateOfBirth}) · {profile.heightCm} cm · {profile.weightKg} kg
                    </p>
                  </div>
                  <button
                    onClick={() => setIsEditModalOpen(true)}
                    className="h-9 px-3.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-medium border border-zinc-700 transition inline-flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>

                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-2 text-xs tabular-nums">
                  <span className="font-medium text-zinc-300 block">
                    Current snapshot
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-zinc-400">
                    <div>
                      BMI:{" "}
                      <span className="text-white font-medium">
                        {stats.bmi} ({stats.bmiCategory})
                      </span>
                    </div>
                    <div>
                      Body fat:{" "}
                      <span className="text-white font-medium">
                        {stats.bodyFatPct}% ({stats.bodyFatMethod})
                      </span>
                    </div>
                    <div>
                      BMR: <span className="text-white font-medium">{stats.bmr} kcal</span>
                    </div>
                    <div>
                      TDEE: <span className="text-white font-medium">{stats.tdee} kcal</span>
                    </div>
                    <div>
                      Target:{" "}
                      <span className="text-white font-medium">
                        {stats.targetCalories} kcal
                      </span>
                    </div>
                    <div>
                      Check-ins:{" "}
                      <span className="text-white font-medium">
                        {progressSummary.totalCheckIns} saved
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-zinc-200 block">
                      Sign out
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Ends your session on this browser; cloud data stays saved.
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="h-9 px-3.5 bg-red-950/70 hover:bg-red-900/80 border border-red-800/70 text-red-200 rounded-xl text-xs font-medium transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        existingProfile={profile}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
