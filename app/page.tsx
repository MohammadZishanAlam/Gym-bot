"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChatMessage,
  ProgressEntry,
  UserSessionPayload,
} from "../types/fitness";
import AuthScreen from "../components/AuthScreen";
import FitnessDashboard from "../components/FitnessDashboard";
import ProgressReport from "../components/ProgressReport";
import CoachView from "../components/CoachView";
import AccountView from "../components/AccountView";
import EditProfileModal, {
  EditProfileInput,
} from "../components/EditProfileModal";
import { ThemeToggle } from "../components/ThemeProvider";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Tabs, TabOption } from "../components/ui/Tabs";
import {
  Activity,
  Dumbbell,
  Flame,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  Target,
} from "lucide-react";

type ActiveTab = "dashboard" | "report" | "chat" | "settings";

interface NavTabItem extends TabOption<ActiveTab> {
  mobileLabel: string;
}

const NAV_TABS: NavTabItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    mobileLabel: "Dashboard",
    icon: <LayoutDashboard className="w-3.5 h-3.5" />,
  },
  {
    id: "report",
    label: "Daily Progress",
    mobileLabel: "Daily",
    icon: <Target className="w-3.5 h-3.5" />,
  },
  {
    id: "chat",
    label: "AI Coach",
    mobileLabel: "Coach",
    icon: <MessageSquare className="w-3.5 h-3.5" />,
  },
  {
    id: "settings",
    label: "Account",
    mobileLabel: "Account",
    icon: <Settings className="w-3.5 h-3.5" />,
  },
];

function computeCheckInStreakDays(entries: ProgressEntry[]): number {
  if (entries.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(entries.map((e) => e.recordedAt.slice(0, 10)))
  ).sort((a, b) => (a > b ? -1 : 1));

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(`${uniqueDays[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${uniqueDays[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((prev - curr) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export default function Home() {
  const [session, setSession] = useState<UserSessionPayload | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  // Forced password setup state for authenticated legacy sessions
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [settingPassword, setSettingPassword] = useState(false);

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

  const streakDays = useMemo(
    () => computeCheckInStreakDays(session?.progressLogs ?? []),
    [session?.progressLogs]
  );

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }
    setSettingPassword(true);
    try {
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.error || "Unable to set password.");
        return;
      }
      setSession(data as UserSessionPayload);
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setPasswordError("Network error while saving password.");
    } finally {
      setSettingPassword(false);
    }
  };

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

  const handleQuickWeightUpdate = async (newWeightKg: number, note?: string) => {
    await handleLogCheckIn({
      weightKg: newWeightKg,
      workoutDone: false,
      notes: note?.trim() || "Quick weight update",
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

    const userMessage: ChatMessage = {
      role: "user",
      content: textToSend.trim(),
      createdAt: new Date().toISOString(),
    };
    const optimisticMessages = [...session.chatMessages, userMessage];

    setSession({
      ...session,
      chatMessages: optimisticMessages,
    });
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
                  {
                    role: "assistant",
                    content: data.content,
                    createdAt: new Date().toISOString(),
                  },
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
                    createdAt: new Date().toISOString(),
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
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : prev
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleAskAI = (prompt: string) => {
    setActiveTab("chat");
    sendMessage(prompt);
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
            content: `Conversation cleared, ${session.profile.name}. Your ${session.stats.adaptivePhase} calibration (${session.stats.targetCalories} kcal) and check-in history remain active.`,
            createdAt: new Date().toISOString(),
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

  const handleDeleteAccount = async (password: string) => {
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Unable to delete account.");
    }
    setSession(null);
    setActiveTab("dashboard");
  };

  if (isCheckingAuth) {
    return (
      <div className="h-screen bg-zinc-50 dark:bg-[#09090b] flex items-center justify-center text-zinc-600 dark:text-zinc-300 text-sm">
        <Activity className="w-4 h-4 animate-spin mr-2 text-emerald-600 dark:text-emerald-400" />{" "}
        Loading session...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onAuthenticated={(data) => setSession(data)} />;
  }

  if (session.requiresPasswordSetup) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="w-full max-w-[440px] space-y-4 relative z-10">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-zinc-900 dark:text-white">
                  Gymbot
                </h1>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Security upgrade required
                </p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          <Card padding="md" className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                Set your account password
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Gymbot replaced birthdate PIN sign-in with passwords. Set a password for {session.profile.name} to continue.
              </p>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/40 text-xs text-red-700 dark:text-red-200"
              >
                {passwordError}
              </div>
            )}

            <form onSubmit={handleSetPassword} className="space-y-4">
              <Input
                id="upgrade-new-password"
                label="New password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                hint="Include at least one letter and one number."
              />
              <Input
                id="upgrade-confirm-password"
                label="Confirm password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleLogout}
                  disabled={settingPassword}
                >
                  Sign out
                </Button>
                <Button type="submit" fullWidth disabled={settingPassword}>
                  {settingPassword ? "Saving..." : "Save password"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  const { profile, stats, progressLogs, progressSummary, chatMessages } =
    session;

  return (
    <div className="flex flex-col h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 relative overflow-hidden">
      {/* Ambient Photographic + Atmospheric Background Canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden print:hidden"
      >
        <img
          src="/images/hero-dashboard-dark.jpg"
          alt=""
          className="hidden dark:block w-full h-full object-cover opacity-[0.16] scale-105 blur-[2px]"
        />
        <img
          src="/images/hero-dashboard-light.jpg"
          alt=""
          className="block dark:hidden w-full h-full object-cover opacity-[0.18] scale-105 blur-[2px]"
        />
        <div className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-24 w-[520px] h-[520px] rounded-full bg-cyan-500/10 dark:bg-teal-500/12 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/75 via-zinc-50/85 to-zinc-100/95 dark:from-[#09090b]/75 dark:via-[#09090b]/85 dark:to-[#09090b]/95" />
      </div>

      {/* Top Bar */}
      <header className="h-14 border-b border-zinc-200/90 dark:border-zinc-800/90 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md sticky top-0 z-30 print:hidden flex-shrink-0">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Dumbbell className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base text-zinc-900 dark:text-white tracking-tight">
              Gymbot
            </span>
          </div>

          {/* Desktop / Tablet Pill Navigation */}
          <div className="hidden md:flex flex-shrink-0">
            <Tabs
              options={NAV_TABS}
              value={activeTab}
              variant="pill"
              onChange={setActiveTab}
              ariaLabel="Primary navigation"
            />
          </div>

          {/* User Chip + Streak + Theme Toggle + Logout */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="flex items-center gap-2 pl-1.5 pr-2.5 h-8 bg-zinc-100/90 dark:bg-zinc-900/90 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full border border-zinc-200 dark:border-zinc-800 transition text-xs cursor-pointer min-w-0 max-w-[140px] sm:max-w-[210px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white text-[11px] font-semibold flex-shrink-0">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <span className="text-zinc-900 dark:text-zinc-200 font-medium truncate">
                {profile.name}
              </span>
              <span className="hidden sm:inline text-zinc-600 dark:text-zinc-400 text-xs tabular-nums flex-shrink-0">
                · {profile.weightKg} kg
              </span>
            </button>

            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium tabular-nums flex-shrink-0">
              <Flame className="w-3.5 h-3.5" />
              Streak: {streakDays} {streakDays === 1 ? "Day" : "Days"}
            </span>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="h-8 w-8 inline-flex items-center justify-center bg-white/90 dark:bg-zinc-900/90 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-300 rounded-xl border border-zinc-300 dark:border-zinc-800 transition cursor-pointer flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative z-10">
        {activeTab === "dashboard" && (
          <div className="h-full overflow-y-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8">
            <FitnessDashboard
              profile={profile}
              stats={stats}
              entries={progressLogs}
              summary={progressSummary}
              streakDays={streakDays}
              onEditProfile={() => setIsEditModalOpen(true)}
              onQuickWeightUpdate={handleQuickWeightUpdate}
              onLogCheckIn={handleLogCheckIn}
              onDeleteEntry={handleDeleteEntry}
              onAskAI={handleAskAI}
            />
          </div>
        )}

        {activeTab === "report" && (
          <div className="h-full overflow-y-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8">
            <ProgressReport
              profile={profile}
              stats={stats}
              summary={progressSummary}
              streakDays={streakDays}
              onAskAI={handleAskAI}
            />
          </div>
        )}

        {activeTab === "chat" && (
          <CoachView
            profile={profile}
            stats={stats}
            summary={progressSummary}
            messages={chatMessages}
            loading={chatLoading}
            streakDays={streakDays}
            onSendMessage={sendMessage}
            onClearChat={handleClearChat}
            onGoToDailyProgress={() => setActiveTab("report")}
          />
        )}

        {activeTab === "settings" && (
          <div className="h-full overflow-y-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8">
            <AccountView
              profile={profile}
              stats={stats}
              summary={progressSummary}
              onEditProfile={() => setIsEditModalOpen(true)}
              onLogout={handleLogout}
              onDeleteAccount={handleDeleteAccount}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-4 px-2 print:hidden"
      >
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium rounded-xl my-1 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                active
                  ? "text-emerald-600 dark:text-emerald-400 bg-zinc-100 dark:bg-zinc-900"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              {tab.icon}
              <span>{tab.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        existingProfile={profile}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
