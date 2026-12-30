"use client";

import { useEffect, useState } from "react";
import {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  UserSessionPayload,
} from "../types/fitness";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Dumbbell,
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

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Sign in state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginBirthdate, setLoginBirthdate] = useState("");

  // Registration step 1
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [username, setUsername] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  // Registration step 2
  const [name, setName] = useState("");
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          birthdate: loginBirthdate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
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

    if (!dateOfBirth) {
      setError("Enter your birthdate.");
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col justify-center items-center px-4 py-6">
      <div className="w-full max-w-[440px] space-y-4">
        {/* Compact Brand Header */}
        <div className="flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white leading-tight">
              Gymbot
            </h1>
            <p className="text-xs text-zinc-400">
              Personal body metrics, progress logs, and training plans
            </p>
          </div>
        </div>

        {/* Setup diagnostic banner (hidden once configured) */}
        {setupIncomplete && (
          <div className="bg-amber-950/50 border border-amber-500/30 rounded-xl p-3.5 text-xs text-amber-200 space-y-1">
            <div className="font-medium flex items-center gap-1.5 text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> Database setup required
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-amber-100/80 text-[11px]">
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
          </div>
        )}

        {/* Main Card */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-950 rounded-xl border border-zinc-800 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-medium transition cursor-pointer ${
                mode === "login"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setRegisterStep(1);
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-medium transition cursor-pointer ${
                mode === "register"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Create account
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/30 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SIGN IN */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Phone number or username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="+919876543210 or username"
                  className="w-full h-10 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition"
                />
                <p className="text-[11px] text-zinc-400 mt-1.5">
                  Include country code when signing in with your phone number.
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-birthdate"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Birthdate (PIN)
                </label>
                <input
                  id="login-birthdate"
                  type="date"
                  required
                  min="1920-01-01"
                  max={maxDob}
                  value={loginBirthdate}
                  onChange={(e) => setLoginBirthdate(e.target.value)}
                  className="w-full h-10 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500 transition [color-scheme:dark]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition cursor-pointer"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          )}

          {/* REGISTER STEP 1 */}
          {mode === "register" && registerStep === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-3.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="font-medium text-emerald-400">Step 1 of 2 · Account</span>
                <span>Phone required</span>
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Phone number
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="h-10 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.label} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1 h-10 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Username <span className="text-zinc-500 font-normal">(optional)</span>
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. zishan_fit"
                  className="w-full h-10 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-dob"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Birthdate
                </label>
                <input
                  id="reg-dob"
                  type="date"
                  required
                  min="1920-01-01"
                  max={maxDob}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full h-10 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500 transition [color-scheme:dark]"
                />
                <p className="text-[11px] text-zinc-400 mt-1">
                  Used as your login PIN and to calculate your age automatically.
                </p>
              </div>

              <button
                type="submit"
                className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* REGISTER STEP 2 */}
          {mode === "register" && registerStep === 2 && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-emerald-400">Step 2 of 2 · Body metrics</span>
                <button
                  type="button"
                  onClick={() => setRegisterStep(1)}
                  className="text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-medium text-zinc-300 mb-1"
                  >
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-zinc-300 mb-1">
                    Sex
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender("male")}
                      className={`h-9 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        gender === "male"
                          ? "bg-emerald-500/15 border-emerald-500/70 text-emerald-300"
                          : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Male
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("female")}
                      className={`h-9 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        gender === "female"
                          ? "bg-emerald-500/15 border-emerald-500/70 text-emerald-300"
                          : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Female
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="reg-height"
                    className="block text-xs font-medium text-zinc-300 mb-1"
                  >
                    Height (cm)
                  </label>
                  <input
                    id="reg-height"
                    type="number"
                    required
                    min={100}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-weight"
                    className="block text-xs font-medium text-zinc-300 mb-1"
                  >
                    Weight (kg)
                  </label>
                  <input
                    id="reg-weight"
                    type="number"
                    step="0.1"
                    required
                    min={25}
                    max={350}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-target"
                    className="block text-xs font-medium text-zinc-300 mb-1"
                  >
                    Target (kg)
                  </label>
                  <input
                    id="reg-target"
                    type="number"
                    step="0.1"
                    required
                    min={25}
                    max={350}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="reg-activity"
                    className="block text-xs font-medium text-zinc-300 mb-1"
                  >
                    Activity level
                  </label>
                  <select
                    id="reg-activity"
                    value={activityLevel}
                    onChange={(e) =>
                      setActivityLevel(e.target.value as ActivityLevel)
                    }
                    className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Light (1-3 days/wk)</option>
                    <option value="moderate">Moderate (3-5 days/wk)</option>
                    <option value="active">Very active (6-7 days/wk)</option>
                    <option value="very_active">Athlete (2x/day)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-diet"
                    className="block text-xs font-medium text-zinc-300 mb-1"
                  >
                    Diet
                  </label>
                  <select
                    id="reg-diet"
                    value={dietaryPreference}
                    onChange={(e) =>
                      setDietaryPreference(e.target.value as DietaryPreference)
                    }
                    className="w-full h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="non_veg">Standard / Non-veg</option>
                    <option value="vegetarian">Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="keto">Keto / Low-carb</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-1">
                  Primary goal
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {GOALS.map((g) => (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => setFitnessGoal(g.id)}
                      className={`h-9 px-2 rounded-xl border text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                        fitnessGoal === g.id
                          ? "bg-emerald-500/15 border-emerald-500/70 text-emerald-300"
                          : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"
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
                  className="text-[11px] text-zinc-400 hover:text-emerald-400 underline cursor-pointer"
                >
                  {showMeasurements
                    ? "Hide optional body measurements"
                    : "+ Add waist, neck & hip (cm) for Navy body fat"}
                </button>
                {showMeasurements && (
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    <input
                      aria-label="Neck circumference in cm"
                      type="number"
                      step="0.1"
                      placeholder="Neck (cm)"
                      value={neckCm}
                      onChange={(e) => setNeckCm(e.target.value)}
                      className="h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white"
                    />
                    <input
                      aria-label="Waist circumference in cm"
                      type="number"
                      step="0.1"
                      placeholder="Waist (cm)"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      className="h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white"
                    />
                    <input
                      aria-label="Hip circumference in cm"
                      type="number"
                      step="0.1"
                      placeholder={gender === "female" ? "Hip (cm)" : "Hip (opt.)"}
                      value={hipCm}
                      onChange={(e) => setHipCm(e.target.value)}
                      className="h-9 bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs text-white"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition cursor-pointer"
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}

          <div className="mt-4 pt-3.5 border-t border-zinc-800/80 flex items-center gap-2 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span>
              Your profile and progress logs are private to your account across devices.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
