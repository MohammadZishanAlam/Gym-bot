"use client";

import { useState, useRef, useEffect } from "react";
import { ChatMessage, UserSessionPayload } from "../types/fitness";
import AuthScreen from "../components/AuthScreen";
import FitnessDashboard from "../components/FitnessDashboard";
import ProgressReport from "../components/ProgressReport";
import EditProfileModal, { EditProfileInput } from "../components/EditProfileModal";
import {
  Dumbbell,
  Send,
  Bot,
  User,
  Activity,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Edit3,
  Trash2,
  TrendingUp,
  LogOut,
  Phone,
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

  // Check active server httpOnly session on load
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
      notes: "Quick dashboard weight update",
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
                    content: `⚠️ ${data.error || "Failed to communicate with AI."}`,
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
                  content: `⚠️ Network error: ${
                    err instanceof Error ? err.message : "Check connection."
                  }`,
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
      `Review my progress report: I started at ${s.startWeightKg} kg and am currently at ${s.currentWeightKg} kg (change: ${
        s.weightDeltaKg >= 0 ? "+" : ""
      }${s.weightDeltaKg} kg across ${s.totalCheckIns} check-ins, ${
        s.workoutsCompleted
      } workouts logged). My target weight is ${profile.targetWeightKg} kg and current BMI is ${
        stats.bmi
      }, Body Fat is ${stats.bodyFatPct}%. How am I doing and what should I adjust next?`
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
            content: `👋 Chat cleared, ${session.profile.name}. Your biometrics and progress report are still saved — ask me anything!`,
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
      <div className="h-screen bg-slate-950 flex items-center justify-center text-teal-400 font-medium text-sm">
        <Activity className="w-5 h-5 animate-spin mr-2" /> Checking secure session...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onAuthenticated={(data) => setSession(data)} />;
  }

  const { profile, stats, progressLogs, progressSummary, chatMessages } =
    session;

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 font-sans selection:bg-teal-500 selection:text-white">
      {/* Top App Bar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-30 print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-teal-500 to-emerald-600 text-white rounded-xl shadow-lg shadow-teal-500/20 flex-shrink-0">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base sm:text-lg text-white tracking-wide">
                Gymbot AI
              </h1>
              <span className="text-[10px] bg-teal-500/20 text-teal-300 font-mono px-2 py-0.5 rounded-full border border-teal-500/30">
                PRIVATE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Cross-Device Fitness & Progress Tracker
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center bg-slate-950/80 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab("report")}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === "report"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Progress Report</span>
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === "chat"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI Coach</span>
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === "settings"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Account</span>
          </button>
        </div>

        {/* User Chip + Sign Out */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="hidden md:flex items-center gap-2 pl-2 pr-3 py-1 bg-slate-800/80 hover:bg-slate-800 rounded-full border border-slate-700/80 transition text-xs cursor-pointer"
          >
            <div className="w-5 h-5 rounded-full bg-teal-600 flex items-center justify-center text-white text-[10px] font-bold">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-slate-200 font-medium">{profile.name}</span>
            <span className="text-teal-400 text-[11px] font-mono">
              ({profile.weightKg}kg)
            </span>
          </button>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 bg-slate-800/80 hover:bg-red-950/70 text-slate-300 hover:text-red-300 rounded-xl border border-slate-700 hover:border-red-500/40 transition cursor-pointer"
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
            <div className="bg-slate-900/60 border-b border-slate-800/80 px-6 py-2 flex items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-teal-400 font-bold">🎯 Live Context:</span>
                <span>{profile.name}</span>
                <span>•</span>
                <span>{profile.weightKg}kg</span>
                <span>•</span>
                <span>BF: {stats.bodyFatPct}%</span>
                <span>•</span>
                <span>Target: {stats.targetCalories} kcal</span>
                <span>•</span>
                <span>Protein: {stats.macros.proteinGrams}g</span>
              </div>
              <button
                onClick={handleClearChat}
                className="text-slate-400 hover:text-red-300 font-semibold flex items-center gap-1 flex-shrink-0 cursor-pointer"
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
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center flex-shrink-0 text-white shadow-md">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                      m.role === "user"
                        ? "bg-teal-600 text-white rounded-br-none"
                        : "bg-slate-900 border border-slate-800/80 text-slate-200 rounded-bl-none"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === "user" && (
                    <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center flex-shrink-0 text-slate-200 shadow-md">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}

              {chatLoading && (
                <div className="flex gap-3 items-center text-slate-400 text-sm">
                  <div className="w-8 h-8 rounded-full bg-teal-600/30 border border-teal-500/40 flex items-center justify-center text-teal-400 animate-pulse">
                    <Activity className="w-4 h-4 animate-spin" />
                  </div>
                  <span className="text-xs text-teal-300 font-medium">
                    Gymbot is analyzing your metrics and crafting advice...
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </main>

            <footer className="p-4 border-t border-slate-800/80 bg-slate-900/60 backdrop-blur">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="max-w-3xl mx-auto flex gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask Gymbot for custom workouts, recipes (${stats.targetCalories} kcal), progress tips...`}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 transition shadow-inner"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !input.trim()}
                  className="px-5 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-40 text-white font-medium rounded-xl text-sm flex items-center gap-2 transition shadow-lg shadow-teal-900/30 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </footer>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="h-full overflow-y-auto p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                <Settings className="w-5 h-5 text-teal-400" /> Account & Personal Data
              </h2>
              <p className="text-xs text-slate-400">
                Your profile and progress history are stored in the cloud and accessible only when signed into your account.
              </p>

              <div className="mt-6 space-y-4">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      {profile.name}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-teal-400" />{" "}
                      {profile.phoneNumber}
                      {profile.username && (
                        <span className="text-teal-300 font-mono">
                          • @{profile.username}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {profile.gender} • {profile.age} yrs (DOB: {profile.dateOfBirth}) • {profile.heightCm} cm • {profile.weightKg} kg
                    </p>
                  </div>
                  <button
                    onClick={() => setIsEditModalOpen(true)}
                    className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Update Info
                  </button>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
                  <span className="font-semibold text-slate-300 block">
                    📊 Current Biometrics:
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-slate-400">
                    <div>
                      BMI:{" "}
                      <strong className="text-white">
                        {stats.bmi} ({stats.bmiCategory})
                      </strong>
                    </div>
                    <div>
                      Body Fat:{" "}
                      <strong className="text-white">
                        {stats.bodyFatPct}% ({stats.bodyFatMethod})
                      </strong>
                    </div>
                    <div>
                      BMR: <strong className="text-white">{stats.bmr} kcal</strong>
                    </div>
                    <div>
                      TDEE: <strong className="text-white">{stats.tdee} kcal</strong>
                    </div>
                    <div>
                      Target:{" "}
                      <strong className="text-white">
                        {stats.targetCalories} kcal
                      </strong>
                    </div>
                    <div>
                      Check-Ins:{" "}
                      <strong className="text-white">
                        {progressSummary.totalCheckIns} saved
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-200 block">
                      Sign Out of This Device
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Clears your active session cookie on this browser. Your saved progress stays safe in the cloud.
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 bg-red-950 hover:bg-red-900 border border-red-800 text-red-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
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
