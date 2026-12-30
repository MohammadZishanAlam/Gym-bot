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
  ArrowRight,
  Calendar,
  CheckCircle2,
  Dumbbell,
  Lock,
  Phone,
  ShieldCheck,
  Target,
  User,
  UserPlus,
  LogIn,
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
  { code: "+1", label: "+1 (US/CA)" },
  { code: "+44", label: "+44 (UK)" },
  { code: "+971", label: "+971 (UAE)" },
  { code: "+61", label: "+61 (AU)" },
  { code: "+65", label: "+65 (SG)" },
  { code: "", label: "Other (+)" },
];

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginBirthdate, setLoginBirthdate] = useState("");

  // Registration Step 1: Account fields
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [username, setUsername] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  // Registration Step 2: Biometrics & goals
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
      setError("Please enter a valid phone number (10-15 digits).");
      return;
    }

    if (username.trim() && !/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError(
        "Username must be 3-24 characters using only letters, numbers, or underscores."
      );
      return;
    }

    if (!dateOfBirth) {
      setError("Birthdate is required (it works as your login PIN and age).");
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3.5 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl shadow-lg shadow-teal-500/20">
            <Dumbbell className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Gymbot AI <span className="text-teal-400">Personal Vault</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Cross-device personal fitness tracker, metabolic calculator, and AI coach. Sign in to access your private progress report.
          </p>
        </div>

        {/* Cloud DB Setup Warning (shown only when env vars / SQL schema aren't configured yet) */}
        {setupIncomplete && (
          <div className="bg-amber-950/60 border border-amber-500/40 rounded-2xl p-4 text-xs text-amber-200 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> Cloud Database Setup Pending
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-amber-100/90">
              {!health.config?.databaseUrl && (
                <li>Missing <code>DATABASE_URL</code> (Neon Postgres free connection string).</li>
              )}
              {!health.config?.sessionSecret && (
                <li>Missing <code>SESSION_SECRET</code> (random 16+ char secret string).</li>
              )}
              {health.config?.databaseUrl && !health.database?.schemaReady && (
                <li>
                  Connected to Postgres, but tables are missing — run <code>db/schema.sql</code> in Neon SQL Editor.
                </li>
              )}
              {health.database?.error && <li>DB Error: {health.database.error}</li>}
            </ul>
          </div>
        )}

        {/* Auth Card */}
        <div className="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === "login"
                  ? "bg-teal-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setRegisterStep(1);
                setError(null);
              }}
              className={`py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === "register"
                  ? "bg-teal-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> New Registration
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-teal-400" /> Phone Number or Username
                </label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="e.g. +919876543210 or zishan"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 transition"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  If signing in by phone, include your country code (e.g. +91...).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-400" /> Birthdate PIN
                </label>
                <input
                  type="date"
                  required
                  min="1920-01-01"
                  max={new Date().toISOString().slice(0, 10)}
                  value={loginBirthdate}
                  onChange={(e) => setLoginBirthdate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-teal-500 transition [color-scheme:dark]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-teal-900/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                {loading ? "Signing In..." : "Access My Fitness Report"}
              </button>
            </form>
          )}

          {/* REGISTRATION STEP 1: PHONE + OPTIONAL USERNAME + BIRTHDATE PIN */}
          {mode === "register" && registerStep === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-4">
              <div className="flex items-center justify-between text-[11px] text-teal-400 font-semibold pb-1">
                <span>Step 1 of 2: Account & Login PIN</span>
                <span className="text-slate-500">Phone Required</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-teal-400" /> Phone Number <span className="text-red-400">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-3 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.label} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 transition"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Registration requires a valid phone number.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-teal-400" /> Username <span className="text-slate-500 font-normal">(optional login alias)</span>
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. zishan_fit"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-400" /> Birthdate (Your Login PIN & Age) <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  required
                  min="1920-01-01"
                  max={new Date().toISOString().slice(0, 10)}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-teal-500 transition [color-scheme:dark]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Used as your PIN to sign in across devices and auto-calculates your age.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-teal-900/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                Continue to Biometrics <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* REGISTRATION STEP 2: BIOMETRICS & FITNESS GOALS */}
          {mode === "register" && registerStep === 2 && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="flex items-center justify-between text-[11px] text-teal-400 font-semibold pb-1">
                <span>Step 2 of 2: Personal Biometrics</span>
                <button
                  type="button"
                  onClick={() => setRegisterStep(1)}
                  className="text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Back to Account
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Biological Gender
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender("male")}
                      className={`py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        gender === "male"
                          ? "bg-teal-600/20 border-teal-500 text-teal-300"
                          : "bg-slate-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      👨 Male
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("female")}
                      className={`py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        gender === "female"
                          ? "bg-teal-600/20 border-teal-500 text-teal-300"
                          : "bg-slate-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      👩 Female
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    min={25}
                    max={350}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Target (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    min={25}
                    max={350}
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Activity Level
                  </label>
                  <select
                    value={activityLevel}
                    onChange={(e) =>
                      setActivityLevel(e.target.value as ActivityLevel)
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="sedentary">Sedentary (Little exercise)</option>
                    <option value="light">Light (1-3 days/week)</option>
                    <option value="moderate">Moderate (3-5 days/week)</option>
                    <option value="active">Very Active (6-7 days/week)</option>
                    <option value="very_active">Athlete (2x/day)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Dietary Preference
                  </label>
                  <select
                    value={dietaryPreference}
                    onChange={(e) =>
                      setDietaryPreference(e.target.value as DietaryPreference)
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="non_veg">Non-Vegetarian</option>
                    <option value="vegetarian">Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="keto">Keto / Low-Carb</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-teal-400" /> Fitness Goal
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "fat_loss", label: "🔥 Fat Loss" },
                    { id: "muscle_gain", label: "💪 Muscle Gain" },
                    { id: "maintenance", label: "⚖️ Maintain" },
                    { id: "endurance", label: "🏃 Endurance" },
                  ].map((g) => (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => setFitnessGoal(g.id as FitnessGoal)}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        fitnessGoal === g.id
                          ? "bg-teal-600/20 border-teal-500 text-teal-200"
                          : "bg-slate-950 border-slate-800 text-slate-400"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Body Fat Tape Measurements */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowMeasurements(!showMeasurements)}
                  className="text-xs text-teal-400 hover:text-teal-300 font-medium underline cursor-pointer"
                >
                  {showMeasurements
                    ? "Hide optional body measurements"
                    : "+ Add Neck/Waist/Hip cm for U.S. Navy Body Fat % (optional)"}
                </button>
                {showMeasurements && (
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Neck (cm)"
                      value={neckCm}
                      onChange={(e) => setNeckCm(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Waist (cm)"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder={gender === "female" ? "Hip (cm)" : "Hip (opt.)"}
                      value={hipCm}
                      onChange={(e) => setHipCm(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-teal-900/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {loading ? "Creating Your Profile..." : "Create Account & Save Baseline"}
              </button>
            </form>
          )}

          {/* Privacy Guarantee */}
          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-400 flex-shrink-0" />
            <span>
              Your profile, weigh-ins, and progress report are strictly private to your signed-in account and synced across devices.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
