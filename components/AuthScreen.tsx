"use client";

import { useEffect, useState } from "react";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  UserSessionPayload,
} from "../types/fitness";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { Input, Select } from "./ui/Input";
import { Tabs } from "./ui/Tabs";
import { ThemeToggle } from "./ThemeProvider";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Dumbbell,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

interface AuthScreenProps {
  onAuthenticated: (data: UserSessionPayload) => void;
}

interface HealthStatus {
  ok: boolean;
  config?: {
    databaseUrl: boolean;
    sessionSecret: boolean;
    geminiKey: boolean;
  };
  database?: {
    connected: boolean;
    schemaReady: boolean;
    error: string | null;
  };
}

const COUNTRY_CODES = [
  { code: "+91", label: "+91 (IN)" },
  { code: "+1", label: "+1 (US)" },
  { code: "+44", label: "+44 (UK)" },
  { code: "+971", label: "+971 (AE)" },
  { code: "+61", label: "+61 (AU)" },
  { code: "+65", label: "+65 (SG)" },
  { code: "", label: "Other" },
];

const GOALS: { id: FitnessGoal; label: string }[] = [
  { id: "fat_loss", label: "Fat loss" },
  { id: "muscle_gain", label: "Muscle" },
  { id: "maintenance", label: "Maintain" },
  { id: "endurance", label: "Endurance" },
];

const MODE_TABS = [
  { id: "login" as const, label: "Sign in" },
  { id: "register" as const, label: "Create account" },
];

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [migrateMode, setMigrateMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Sign in state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Legacy migration state
  const [migratePhone, setMigratePhone] = useState("");
  const [migrateBirthdate, setMigrateBirthdate] = useState("");
  const [migrateNewPassword, setMigrateNewPassword] = useState("");
  const [migrateConfirmPassword, setMigrateConfirmPassword] = useState("");

  // Registration step 1
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Registration step 2
  const [name, setName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [heightCm, setHeightCm] = useState("175");
  const [weightKg, setWeightKg] = useState("72");
  const [targetWeightKg, setTargetWeightKg] = useState("70");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>("fat_loss");
  const [dietaryPreference, setDietaryPreference] =
    useState<DietaryPreference>("non_veg");
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [neckCm, setNeckCm] = useState("");
  const [waistCm, setWaistCm] = useState("");
  const [hipCm, setHipCm] = useState("");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: HealthStatus) => setHealth(data))
      .catch(() => undefined);
  }, []);

  const buildFullPhone = (): string => {
    const clean = phoneInput.trim();
    if (!clean) return "";
    if (clean.startsWith("+") || !countryCode) return clean;
    return `${countryCode}${clean.replace(/\D/g, "")}`;
  };

  const handleModeChange = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setMigrateMode(false);
    setRegisterStep(1);
    setError(null);
    setNotice(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "PASSWORD_MIGRATION_REQUIRED") {
          setMigratePhone(loginIdentifier.trim());
          setMigrateMode(true);
          setNotice(
            "Your account still uses a birthdate PIN. Verify your birthdate below to set a password."
          );
          return;
        }
        setError(data.error || "Sign in failed.");
        return;
      }
      onAuthenticated(data as UserSessionPayload);
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleMigratePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (migrateNewPassword !== migrateConfirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/migrate-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: migratePhone.trim(),
          birthdate: migrateBirthdate,
          newPassword: migrateNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to set password.");
        return;
      }
      onAuthenticated(data as UserSessionPayload);
    } catch {
      setError("Network error while setting password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = phoneInput.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setError("Enter a valid phone number (10-15 digits).");
      return;
    }

    if (username.trim() && !/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError(
        "Username must be 3-24 characters (letters, numbers, or underscores)."
      );
      return;
    }

    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(
        "Password must be at least 8 characters with at least one letter and one number."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setRegisterStep(2);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: buildFullPhone(),
          username: username.trim() || null,
          password,
          dateOfBirth,
          name: name.trim(),
          gender,
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          targetWeightKg: Number(targetWeightKg),
          activityLevel,
          fitnessGoal,
          dietaryPreference,
          neckCm: neckCm ? Number(neckCm) : null,
          waistCm: waistCm ? Number(waistCm) : null,
          hipCm: hipCm ? Number(hipCm) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      onAuthenticated(data as UserSessionPayload);
    } catch {
      setError("Network error during registration. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const setupIncomplete = health && !health.ok;
  const maxDob = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Atmospheric Gym Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <img
          src="/images/hero-dashboard-dark.jpg"
          alt=""
          className="hidden dark:block w-full h-full object-cover opacity-20 scale-105 blur-[1px]"
        />
        <img
          src="/images/hero-dashboard-light.jpg"
          alt=""
          className="block dark:hidden w-full h-full object-cover opacity-20 scale-105 blur-[1px]"
        />
        <div className="absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-zinc-50/85 to-zinc-100/95 dark:from-[#09090b]/70 dark:via-[#09090b]/85 dark:to-[#09090b]/95" />
      </div>

      <div className="w-full max-w-[460px] space-y-4 relative z-10">
        {/* Brand Block + Theme Toggle */}
        <div className="flex items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0 shadow-sm dark:shadow-none">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-white leading-tight">
                Gymbot
              </h1>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Personal body metrics, progress logs, and coaching
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        {/* Setup diagnostic banner */}
        {setupIncomplete && (
          <Card
            padding="sm"
            className="border-amber-400/60 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40"
          >
            <div className="text-xs font-medium flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> Database setup required
            </div>
            <ul className="list-disc list-inside space-y-1 text-amber-700 dark:text-amber-200 text-xs mt-2">
              {!health.config?.databaseUrl && (
                <li>Missing <code>DATABASE_URL</code> environment variable.</li>
              )}
              {!health.config?.sessionSecret && (
                <li>Missing <code>SESSION_SECRET</code> environment variable.</li>
              )}
              {health.config?.databaseUrl && !health.database?.schemaReady && (
                <li>Run <code>db/schema.sql</code> in your Neon SQL Editor.</li>
              )}
              {health.database?.error && <li>{health.database.error}</li>}
            </ul>
          </Card>
        )}

        {/* Unified Auth Card */}
        <Card padding="md" className="space-y-4">
          <Tabs
            options={MODE_TABS}
            value={mode}
            onChange={handleModeChange}
            fullWidth
            ariaLabel="Authentication mode"
          />

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 text-xs text-emerald-800 dark:text-emerald-200">
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/40 text-xs text-red-700 dark:text-red-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SIGN IN VIEW */}
          {mode === "login" && !migrateMode && (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                id="login-identifier"
                label="Phone number or username"
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="+919876543210 or username"
                hint="Sign in with your 10-digit phone number, full number, or username."
              />

              <div className="space-y-1">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-10 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-xl pl-3 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" fullWidth disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMigrateMode(true);
                    setError(null);
                    setNotice(null);
                  }}
                  className="text-xs text-zinc-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 underline rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                >
                  Existing user with birthdate PIN? Set a password
                </button>
              </div>
            </form>
          )}

          {/* LEGACY MIGRATION VIEW */}
          {mode === "login" && migrateMode && (
            <form onSubmit={handleMigratePassword} className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Set account password
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMigrateMode(false);
                    setError(null);
                    setNotice(null);
                  }}
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-1 rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign in
                </button>
              </div>

              <Input
                id="migrate-phone"
                label="Registered phone number"
                type="tel"
                required
                value={migratePhone}
                onChange={(e) => setMigratePhone(e.target.value)}
                placeholder="+919876543210"
              />

              <Input
                id="migrate-birthdate"
                label="Previous birthdate PIN"
                type="date"
                required
                min="1920-01-01"
                max={maxDob}
                value={migrateBirthdate}
                onChange={(e) => setMigrateBirthdate(e.target.value)}
                className="[color-scheme:light] dark:[color-scheme:dark]"
              />

              <Input
                id="migrate-new-password"
                label="New password"
                type="password"
                required
                value={migrateNewPassword}
                onChange={(e) => setMigrateNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                hint="Include at least one letter and one number."
              />

              <Input
                id="migrate-confirm-password"
                label="Confirm new password"
                type="password"
                required
                value={migrateConfirmPassword}
                onChange={(e) => setMigrateConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />

              <Button type="submit" fullWidth disabled={loading}>
                {loading ? "Updating account..." : "Save password & sign in"}
              </Button>
            </form>
          )}

          {/* CREATE ACCOUNT STEP 1 */}
          {mode === "register" && registerStep === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Step 1 of 2 · Account
                </span>
                <span>Phone required</span>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
                >
                  Phone number
                </label>
                <div className="flex gap-2">
                  <div className="w-32 flex-shrink-0">
                    <Select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.label} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1 h-10 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                  />
                </div>
              </div>

              <Input
                id="reg-username"
                label="Username (optional)"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. zishan_fit"
              />

              <div className="space-y-1">
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-200"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showRegPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full h-10 bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-800 rounded-xl pl-3 pr-10 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 dark:placeholder-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    aria-label={showRegPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Include at least one letter and one number.
                </p>
              </div>

              <Input
                id="reg-confirm-password"
                label="Confirm password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />

              <Button type="submit" fullWidth>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          )}

          {/* CREATE ACCOUNT STEP 2 */}
          {mode === "register" && registerStep === 2 && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Step 2 of 2 · Body metrics
                </span>
                <button
                  type="button"
                  onClick={() => setRegisterStep(1)}
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white inline-flex items-center gap-1 rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="reg-name"
                  label="Full name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-200">
                    Sex
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender("male")}
                      className={`h-10 rounded-xl border text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        gender === "male"
                          ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "bg-white dark:bg-[#09090b] border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                      }`}
                    >
                      Male
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("female")}
                      className={`h-10 rounded-xl border text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        gender === "female"
                          ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "bg-white dark:bg-[#09090b] border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                      }`}
                    >
                      Female
                    </button>
                  </div>
                </div>
              </div>

              <Input
                id="reg-dob"
                label="Birthdate"
                type="date"
                required
                min="1920-01-01"
                max={maxDob}
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                hint="Used to calculate your age for metabolic formulas."
                className="[color-scheme:light] dark:[color-scheme:dark]"
              />

              <div className="grid grid-cols-3 gap-2">
                <Input
                  id="reg-height"
                  label="Height (cm)"
                  type="number"
                  required
                  min={100}
                  max={250}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="tabular-nums"
                />
                <Input
                  id="reg-weight"
                  label="Weight (kg)"
                  type="number"
                  step="0.1"
                  required
                  min={25}
                  max={350}
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="tabular-nums"
                />
                <Input
                  id="reg-target"
                  label="Target (kg)"
                  type="number"
                  step="0.1"
                  required
                  min={25}
                  max={350}
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  id="reg-activity"
                  label="Activity level"
                  value={activityLevel}
                  onChange={(e) =>
                    setActivityLevel(e.target.value as ActivityLevel)
                  }
                >
                  <option value="sedentary">Sedentary</option>
                  <option value="light">Light (1-3d/wk)</option>
                  <option value="moderate">Moderate (3-5d/wk)</option>
                  <option value="active">Very active (6-7d/wk)</option>
                  <option value="very_active">Athlete (2x/day)</option>
                </Select>

                <Select
                  id="reg-diet"
                  label="Diet"
                  value={dietaryPreference}
                  onChange={(e) =>
                    setDietaryPreference(e.target.value as DietaryPreference)
                  }
                >
                  <option value="non_veg">Standard / Non-veg</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="vegan">Vegan</option>
                  <option value="keto">Keto / Low-carb</option>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-200">
                  Primary goal
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {GOALS.map((g) => (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => setFitnessGoal(g.id)}
                      className={`h-10 px-2 rounded-xl border text-xs font-medium whitespace-nowrap transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        fitnessGoal === g.id
                          ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-600 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300"
                          : "bg-white dark:bg-[#09090b] border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowMeasurements(!showMeasurements)}
                  className="text-xs text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 underline rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
                >
                  {showMeasurements
                    ? "Hide optional body measurements"
                    : "+ Add waist, neck & hip (cm) for Navy body fat"}
                </button>
                {showMeasurements && (
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    <Input
                      aria-label="Neck circumference in cm"
                      type="number"
                      step="0.1"
                      placeholder="Neck (cm)"
                      value={neckCm}
                      onChange={(e) => setNeckCm(e.target.value)}
                    />
                    <Input
                      aria-label="Waist circumference in cm"
                      type="number"
                      step="0.1"
                      placeholder="Waist (cm)"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                    />
                    <Input
                      aria-label="Hip circumference in cm"
                      type="number"
                      step="0.1"
                      placeholder={gender === "female" ? "Hip (cm)" : "Hip (opt.)"}
                      value={hipCm}
                      onChange={(e) => setHipCm(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <Button type="submit" fullWidth disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>
              Your profile and progress logs are private to your account across devices.
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
