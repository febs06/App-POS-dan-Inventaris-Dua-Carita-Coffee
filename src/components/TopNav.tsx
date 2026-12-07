"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  AlertTriangle,
  Calendar,
  UserCheck,
  LogOut,
  Coffee,
} from "lucide-react";

interface TopNavProps {
  onToggleSidebar: () => void;
}

const PAGE_TITLES: Record<string, string> = {
  "/pos": "Kasir",
  "/bazaar-orders": "Pesanan",
  "/po": "Pre-Order",
  "/dashboard": "Dashboard",
  "/stock": "Stok & Resep",
  "/products": "Produk",
  "/finance": "Keuangan",
  "/reports": "Laporan",
  "/analytics": "Analitik",
  "/events": "Event",
  "/customers": "Pelanggan",
  "/suppliers": "Supplier",
  "/vouchers": "Voucher",
  "/settings": "Pengaturan",
};

export default function TopNav({ onToggleSidebar }: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [activeEvent, setActiveEvent] = useState<{
    id: string;
    name: string;
    location: string;
  } | null>(null);
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [activeCashier, setActiveCashier] = useState<{
    id: string;
    name: string;
    role: string;
  } | null>(null);
  const [storeSetting, setStoreSetting] = useState<{
    storeName: string;
    tagline: string | null;
    logoUrl: string | null;
  }>({
    storeName: "Dua Carita Coffee",
    tagline: "Bazaar & Pre-Order System",
    logoUrl: null,
  });

  const role = activeCashier?.role?.trim().toUpperCase();
  const isOwner = role === "OWNER" || role === "MANAGER";

  const pageTitle = PAGE_TITLES[pathname] || "Dua Carita";

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem("active_cashier");
      localStorage.removeItem("active_cashier");
      document.cookie =
        "session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      await fetch("/api/employees/logout", { method: "POST" }).catch(() => {});
      window.dispatchEvent(new Event("cashier-updated"));
      router.push("/login");
    } catch {
      router.push("/login");
    }
  };

  const fetchActiveEvent = () => {
    fetch("/api/events")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const ongoing = data.find(
            (e: { status?: string }) => e.status === "ongoing"
          );
          setActiveEvent(ongoing || null);
        } else {
          setActiveEvent(null);
        }
      })
      .catch(() => {
        setActiveEvent(null);
      });
  };

  const fetchLowStock = () => {
    fetch("/api/stock")
      .then((res) => res.json())
      .then((data) => {
        if (data.lowStockCount !== undefined) {
          setLowStockCount(data.lowStockCount);
        }
      })
      .catch(() => {});
  };

  const loadCashier = () => {
    try {
      const saved =
        sessionStorage.getItem("active_cashier") ||
        localStorage.getItem("active_cashier");
      if (saved) {
        setActiveCashier(JSON.parse(saved));
      } else {
        setActiveCashier(null);
      }
    } catch {
      setActiveCashier(null);
    }
  };

  const loadSettings = async () => {
    try {
      const cached = localStorage.getItem("store_settings");
      if (cached) {
        const parsed = JSON.parse(cached);
        setStoreSetting({
          storeName: parsed.storeName || "Dua Carita Coffee",
          tagline: parsed.tagline ?? "Bazaar & Pre-Order System",
          logoUrl: parsed.logoUrl || null,
        });
      }
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (data && data.storeName) {
        setStoreSetting({
          storeName: data.storeName,
          tagline: data.tagline ?? "Bazaar & Pre-Order System",
          logoUrl: data.logoUrl || null,
        });
        localStorage.setItem("store_settings", JSON.stringify(data));
      }
    } catch {
      // Fallback to default brand
    }
  };

  useEffect(() => {
    fetchActiveEvent();
    fetchLowStock();
    loadCashier();

    const handleEventUpdated = () => fetchActiveEvent();
    const handleCashierUpdated = () => loadCashier();

    window.addEventListener("event-updated", handleEventUpdated);
    window.addEventListener("cashier-updated", handleCashierUpdated);

    return () => {
      window.removeEventListener("event-updated", handleEventUpdated);
      window.removeEventListener("cashier-updated", handleCashierUpdated);
    };
  }, [pathname]);

  useEffect(() => {
    loadSettings();
    const handleSettingsUpdated = () => loadSettings();
    window.addEventListener("settings-updated", handleSettingsUpdated);
    return () =>
      window.removeEventListener("settings-updated", handleSettingsUpdated);
  }, []);

  return (
    <header className="sticky top-2.5 sm:top-3.5 z-30 w-full max-w-[1400px] mx-auto rounded-[24px] sm:rounded-full bg-white/90 dark:bg-[#191414]/90 backdrop-blur-xl border border-black/[0.07] dark:border-white/[0.08] shadow-[0_4px_24px_rgba(27,20,18,0.05)] px-3 sm:px-5 h-14 sm:h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2 no-print">
      {/* Left: Mobile Menu Trigger + Compact Brand Mark */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="h-9 w-9 rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08] text-[#1B1412] dark:text-[#F5EFE6] hover:bg-[#EFECE8] dark:hover:bg-[#2C2322] flex items-center justify-center lg:hidden shrink-0 transition cursor-pointer"
          aria-label="Buka Menu Navigasi"
        >
          <Menu className="h-4 w-4" />
        </button>

        <Link
          href={isOwner ? "/dashboard" : "/pos"}
          className="flex items-center gap-2.5 min-w-0 group"
        >
          {storeSetting.logoUrl ? (
            <img
              src={storeSetting.logoUrl}
              alt={storeSetting.storeName}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full object-cover border border-black/[0.08] dark:border-white/[0.1] bg-white shrink-0"
            />
          ) : (
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#340807] flex items-center justify-center text-white shrink-0 shadow-xs">
              <Coffee className="h-4 w-4" />
            </div>
          )}
          <div className="hidden sm:flex flex-col min-w-0">
            <span className="font-display font-semibold text-sm tracking-tight text-[#1B1412] dark:text-[#F5EFE6] truncate leading-tight">
              {storeSetting.storeName}
            </span>
            <span className="text-[10px] font-medium text-[#786D68] dark:text-[#A89A90] tracking-wide truncate max-w-[160px] md:max-w-[220px] leading-tight">
              {storeSetting.tagline || "Bazaar & Pre-Order System"}
            </span>
          </div>
        </Link>
      </div>

      {/* Center: Editorial Poppins Page Title */}
      <div className="flex items-center justify-center min-w-0 px-2">
        <h1 className="font-display font-semibold text-base sm:text-xl tracking-tight text-[#1B1412] dark:text-[#F5EFE6] truncate">
          {pageTitle}
        </h1>
      </div>

      {/* Right: Event Status Pill, Low-Stock Alert, Cashier Profile & Logout */}
      <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0">
        {/* Ongoing Event Status Dot Pill */}
        {activeEvent ? (
          <div
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300 shrink-0"
            title={`${activeEvent.name} (${activeEvent.location})`}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-semibold truncate max-w-[130px] xl:max-w-[180px]">
              {activeEvent.name}
            </span>
          </div>
        ) : (
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#786D68] dark:text-[#A89A90] shrink-0">
            <Calendar className="h-3.5 w-3.5" />
            <span className="font-medium">Booth Mandiri</span>
          </div>
        )}

        {/* Low Stock Warning Link (Owner / Manager only) */}
        {isOwner && lowStockCount > 0 && (
          <Link
            href="/stock?openWa=true"
            title={`${lowStockCount} bahan baku/produk stok menipis! Klik untuk tinjau stok`}
            className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full bg-[#5C110F]/10 dark:bg-[#5C110F]/30 border border-[#5C110F]/20 dark:border-[#751714]/40 text-[#5C110F] dark:text-[#F5EFE6] text-xs font-semibold hover:bg-[#5C110F]/15 transition shrink-0"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-[#5C110F] dark:text-amber-300 shrink-0" />
            <span className="tabular-nums font-bold">{lowStockCount}</span>
          </Link>
        )}

        {/* Cashier Profile & Logout */}
        <div className="flex items-center gap-1 pl-1">
          <div
            className="flex items-center gap-2 h-9 p-1.5 sm:pl-1.5 sm:pr-3 rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#1B1412] dark:text-[#F5EFE6] shrink-0"
            title={`${activeCashier?.name || "Kasir"} (${activeCashier?.role || "Shift"})`}
          >
            <span className="h-6 w-6 rounded-full bg-[#5C110F] text-white flex items-center justify-center shrink-0">
              <UserCheck className="h-3.5 w-3.5" />
            </span>
            <span className="hidden sm:inline font-semibold truncate max-w-[110px]">
              {activeCashier?.name || "Kasir"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="h-9 w-9 rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] text-[#786D68] dark:text-[#A89A90] hover:bg-[#5C110F] hover:text-white hover:border-[#5C110F] flex items-center justify-center transition shrink-0 cursor-pointer"
            title="Keluar / Ganti Akun"
            aria-label="Keluar dari akun"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
