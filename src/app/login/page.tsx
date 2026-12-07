"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Coffee,
  Lock,
  Mail,
  ShieldCheck,
  Clock,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

interface StoreSetting {
  storeName: string;
  tagline: string | null;
  logoUrl: string | null;
}

interface ActiveEvent {
  id: string;
  name: string;
  location: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [storeSetting, setStoreSetting] = useState<StoreSetting>({
    storeName: "Dua Carita Coffee",
    tagline: "Bazaar & Pre-Order System",
    logoUrl: null,
  });
  const [activeEvent, setActiveEvent] = useState<ActiveEvent | null>(null);
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  // Live Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setCurrentDate(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch store settings & active event
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [settRes, eventRes] = await Promise.all([
          fetch("/api/settings"),
          fetch("/api/events"),
        ]);

        const sett = await settRes.json();
        if (sett && sett.storeName) {
          setStoreSetting(sett);
        }

        const events = await eventRes.json();
        if (Array.isArray(events)) {
          const ongoing = events.find(
            (e: { status?: string }) => e.status === "ongoing"
          );
          if (ongoing) setActiveEvent(ongoing);
        }
      } catch (err) {
        console.error("Failed to load login page data:", err);
      }
    };

    loadInitialData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email akun wajib diisi");
      return;
    }
    if (!password) {
      setError("Password wajib diisi");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/employees/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Email atau password anda salah");
        return;
      }

      // Save cashier info to sessionStorage and localStorage
      sessionStorage.setItem("active_cashier", JSON.stringify(data.employee));
      localStorage.setItem("active_cashier", JSON.stringify(data.employee));
      window.dispatchEvent(new Event("cashier-updated"));

      // Redirect to POS
      router.push("/pos");
    } catch {
      setError("Gagal menghubungi server verifikasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EFECE8] dark:bg-[#110D0D] text-[#1B1412] dark:text-[#F5EFE6] flex flex-col justify-between selection:bg-[#5C110F] selection:text-white px-3 sm:px-6 pt-3 sm:pt-5">
      {/* Top Floating Editorial Header Bar */}
      <header className="w-full max-w-5xl mx-auto rounded-[24px] sm:rounded-full bg-white/90 dark:bg-[#191414]/90 backdrop-blur-xl border border-black/[0.07] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(27,20,18,0.05)] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {storeSetting.logoUrl ? (
            <img
              src={storeSetting.logoUrl}
              alt={storeSetting.storeName}
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-full object-cover border border-black/[0.08] dark:border-white/[0.1] bg-white shrink-0"
            />
          ) : (
            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#340807] flex items-center justify-center text-white shrink-0 shadow-xs">
              <Coffee className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-semibold text-sm sm:text-base text-[#1B1412] dark:text-[#F5EFE6] tracking-tight truncate">
                {storeSetting.storeName}
              </h1>
              <span className="hidden xs:inline-flex text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#5C110F]/10 text-[#5C110F] dark:bg-[#5C110F]/30 dark:text-[#F5EFE6] shrink-0">
                POS
              </span>
            </div>
            <p className="text-[11px] text-[#786D68] dark:text-[#A89A90] font-medium truncate">
              {storeSetting.tagline || "Point of Sale & Pre-Order System"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Active Event Pill */}
          {activeEvent && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-semibold truncate max-w-[160px]">
                {activeEvent.name}
              </span>
            </div>
          )}

          {/* Live Clock */}
          <div className="text-right shrink-0">
            <div className="text-xs sm:text-sm font-display font-semibold text-[#340807] dark:text-[#F5EFE6] tabular-nums tracking-tight flex items-center justify-end gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#A89A90]" />
              <span>{currentTime || "--:--:--"}</span>
            </div>
            <div className="text-[10px] text-[#786D68] dark:text-[#A89A90] font-medium capitalize hidden sm:block">
              {currentDate || ""}
            </div>
          </div>
        </div>
      </header>

      {/* Main Tessel Floating Window Login Card */}
      <main className="flex-1 w-full max-w-md mx-auto py-8 sm:py-12 flex flex-col justify-center">
        {/* Mobile Active Event Pill */}
        {activeEvent && (
          <div className="sm:hidden flex items-center justify-center mb-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] text-xs text-emerald-800 dark:text-emerald-300 shadow-xs">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="font-semibold truncate max-w-[220px]">
                {activeEvent.name}
              </span>
            </div>
          </div>
        )}

        <div className="rounded-[28px] bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] shadow-[0_20px_60px_rgba(52,8,7,0.09)] overflow-hidden">
          {/* Deep Burgundy Editorial Header Band */}
          <div className="bg-[#340807] px-6 sm:px-8 pt-7 pb-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="h-11 w-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <span className="text-[11px] font-display font-medium uppercase tracking-widest text-white/70">
                Dual-Mode Console
              </span>
            </div>
            <h2 className="font-display font-semibold text-xl sm:text-2xl tracking-tight text-white">
              Masuk ke Sistem
            </h2>
            <p className="text-xs text-white/75 mt-1 leading-relaxed">
              Gunakan email dan password akun untuk mengakses kasir booth dan
              inventaris.
            </p>
          </div>

          {/* Crisp Form Surface */}
          <div className="p-6 sm:p-8 space-y-5">
            {error && (
              <div className="p-3.5 rounded-2xl bg-[#5C110F]/8 dark:bg-[#5C110F]/25 border border-[#5C110F]/25 text-[#5C110F] dark:text-rose-200 text-xs flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="font-medium leading-relaxed">{error}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Input Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-xs font-display font-medium text-[#1B1412] dark:text-[#F5EFE6] block"
                >
                  Email Akun
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#786D68] dark:text-[#A89A90]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="email@duacarita.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.08] dark:border-white/[0.1] text-[#1B1412] dark:text-[#F5EFE6] text-sm font-medium transition"
                  />
                </div>
              </div>

              {/* Input Password */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-display font-medium text-[#1B1412] dark:text-[#F5EFE6] block"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#786D68] dark:text-[#A89A90]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Masukkan password"
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.08] dark:border-white/[0.1] text-[#1B1412] dark:text-[#F5EFE6] text-sm font-medium transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#786D68] hover:text-[#1B1412] dark:text-[#A89A90] dark:hover:text-[#F5EFE6] transition cursor-pointer"
                    tabIndex={-1}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Tampilkan password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#5C110F] hover:bg-[#751714] active:scale-[0.99] text-white font-display font-semibold text-sm shadow-md shadow-[#5C110F]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                {loading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Memeriksa Akun...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Sistem</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] text-center">
              <p className="text-[11px] text-[#786D68] dark:text-[#A89A90]">
                Sistem POS & Inventaris Booth Terintegrasi &bull; Dua Carita
                Coffee
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer with extra mobile bottom padding so Netlify badge never overlaps */}
      <footer className="w-full max-w-5xl mx-auto px-4 pt-3 pb-14 sm:pb-6 text-center text-xs text-[#786D68] dark:text-[#A89A90]">
        <p>
          &copy; {new Date().getFullYear()} {storeSetting.storeName} &bull;
          Keamanan terenkripsi PBKDF2
        </p>
      </footer>
    </div>
  );
}
