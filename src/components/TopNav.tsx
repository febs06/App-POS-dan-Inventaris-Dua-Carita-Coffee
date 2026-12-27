"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, Calendar, LogOut, Coffee } from "lucide-react";
import {
  getActiveNavGroup,
  getPageTitle,
  isRouteActive,
} from "./Sidebar";

export default function TopNav() {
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
    tagline: "Bazaar & Pre-Order",
    logoUrl: null,
  });

  const role = activeCashier?.role?.trim().toUpperCase();
  const isOwner = role === "OWNER" || role === "MANAGER";

  const activeGroup = getActiveNavGroup(pathname);
  const pageTitle = getPageTitle(pathname);
  const showMobileSubNav =
    activeGroup !== undefined &&
    activeGroup.subLinks.length > 0 &&
    (!activeGroup.ownerOnly || isOwner);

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

  const loadCachedSettings = () => {
    try {
      const cached = localStorage.getItem("store_settings");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.storeName) {
          setStoreSetting({
            storeName: parsed.storeName,
            tagline: parsed.tagline ?? "Bazaar & Pre-Order",
            logoUrl: parsed.logoUrl || null,
          });
        }
      }
    } catch {
      // Keep default brand
    }
  };

  const fetchShell = async () => {
    try {
      const res = await fetch("/api/shell");
      if (!res.ok) return;
      const data = await res.json();

      setActiveEvent(data.activeEvent ?? null);
      if (typeof data.lowStockCount === "number") {
        setLowStockCount(data.lowStockCount);
      }
      if (data.storeSetting && data.storeSetting.storeName) {
        const nextSetting = {
          storeName: data.storeSetting.storeName,
          tagline: data.storeSetting.tagline ?? "Bazaar & Pre-Order",
          logoUrl: data.storeSetting.logoUrl || null,
        };
        setStoreSetting(nextSetting);
        localStorage.setItem("store_settings", JSON.stringify(nextSetting));
        window.dispatchEvent(new Event("store-settings-updated"));
      }
    } catch {
      // Keep existing state on transient network failure
    }
  };

  const loadCashier = () => {
    try {
      const saved =
        sessionStorage.getItem("active_cashier") ||
        localStorage.getItem("active_cashier");
      setActiveCashier(saved ? JSON.parse(saved) : null);
    } catch {
      setActiveCashier(null);
    }
  };

  useEffect(() => {
    loadCachedSettings();
    loadCashier();
    fetchShell();

    const handleEventUpdated = () => fetchShell();
    const handleSettingsUpdated = () => fetchShell();
    const handleCashierUpdated = () => loadCashier();

    window.addEventListener("event-updated", handleEventUpdated);
    window.addEventListener("settings-updated", handleSettingsUpdated);
    window.addEventListener("cashier-updated", handleCashierUpdated);

    return () => {
      window.removeEventListener("event-updated", handleEventUpdated);
      window.removeEventListener("settings-updated", handleSettingsUpdated);
      window.removeEventListener("cashier-updated", handleCashierUpdated);
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-[#161111]/95 backdrop-blur-sm border-b border-black/[0.08] dark:border-white/[0.08] px-4 md:px-6 flex items-center justify-between gap-3 no-print">
        {/* Left: Brand mark on mobile + Active Page Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={isOwner ? "/dashboard" : "/pos"}
            className="md:hidden shrink-0"
            aria-label={storeSetting.storeName}
          >
            {storeSetting.logoUrl ? (
              <img
                src={storeSetting.logoUrl}
                alt={storeSetting.storeName}
                className="h-7 w-7 rounded-md object-cover border border-black/[0.08] dark:border-white/[0.1] bg-white"
              />
            ) : (
              <div className="h-7 w-7 rounded-md bg-[#340807] text-white flex items-center justify-center">
                <Coffee className="h-3.5 w-3.5" />
              </div>
            )}
          </Link>

          <h1 className="font-display font-semibold text-[15px] md:text-base tracking-tight text-[#1B1412] dark:text-[#F5EFE6] truncate">
            {pageTitle}
          </h1>
        </div>

        {/* Right: Event badge, Low-stock warning, Cashier & Logout */}
        <div className="flex items-center gap-2 shrink-0">
          {activeEvent ? (
            <div
              className="hidden sm:flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-emerald-200/90 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/35 text-[11px] font-medium text-emerald-800 dark:text-emerald-300"
              title={`${activeEvent.name} (${activeEvent.location})`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="truncate max-w-[140px] lg:max-w-[200px]">
                {activeEvent.name}
              </span>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-black/[0.08] dark:border-white/[0.1] text-[11px] font-medium text-[#786D68] dark:text-[#9E9088]">
              <Calendar className="h-3 w-3 shrink-0" />
              <span>Booth Mandiri</span>
            </div>
          )}

          {isOwner && lowStockCount > 0 && (
            <Link
              href="/stock?openWa=true"
              title={`${lowStockCount} bahan baku/produk stok menipis! Klik untuk tinjau stok`}
              className="flex items-center gap-1 h-7 px-2 rounded-md border border-[#5C110F]/25 dark:border-[#F0B4B1]/30 bg-[#5C110F]/[0.06] dark:bg-[#5C110F]/25 text-[#5C110F] dark:text-[#F0B4B1] text-[11px] font-semibold hover:bg-[#5C110F]/[0.12] transition-colors"
            >
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span className="tabular-nums">{lowStockCount}</span>
            </Link>
          )}

          {/* Quiet Cashier Chip + Logout on Desktop */}
          <div className="hidden md:flex items-center gap-1.5 pl-2 ml-1 border-l border-black/[0.08] dark:border-white/[0.08]">
            <span
              className="text-xs font-medium text-[#574C47] dark:text-[#B5A8A0] truncate max-w-[120px]"
              title={`${activeCashier?.name || "Kasir"} (${activeCashier?.role || "Shift"})`}
            >
              {activeCashier?.name || "Kasir"}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar / Ganti Akun"
              aria-label="Keluar dari akun"
              className="h-7 w-7 rounded-md text-[#786D68] dark:text-[#9E9088] hover:text-[#5C110F] dark:hover:text-[#F0B4B1] hover:bg-[#5C110F]/[0.08] dark:hover:bg-[#5C110F]/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Mobile Logout Trigger */}
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar / Ganti Akun"
            aria-label="Keluar dari akun"
            className="md:hidden h-8 w-8 rounded-md text-[#786D68] dark:text-[#9E9088] hover:text-[#5C110F] dark:hover:text-[#F0B4B1] hover:bg-[#5C110F]/[0.08] dark:hover:bg-[#5C110F]/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Slim Horizontal Sub-Nav Strip (< md, only when active group has sub-links) */}
      {showMobileSubNav && activeGroup && (
        <nav
          aria-label={`Sub-menu ${activeGroup.label}`}
          className="md:hidden bg-white dark:bg-[#161111] border-b border-black/[0.08] dark:border-white/[0.08] overflow-x-auto no-scrollbar px-4 flex items-center gap-5 no-print"
        >
          {activeGroup.subLinks.map((sub) => {
            const subActive = isRouteActive(pathname, sub.href);
            return (
              <Link
                key={sub.href}
                href={sub.href}
                aria-current={subActive ? "page" : undefined}
                className={`relative py-2.5 text-xs whitespace-nowrap transition-colors shrink-0 ${
                  subActive
                    ? "text-[#5C110F] dark:text-[#F0B4B1] font-semibold"
                    : "text-[#786D68] dark:text-[#9E9088] hover:text-[#1B1412] dark:hover:text-[#F5EFE6] font-medium"
                }`}
              >
                {sub.label}
                {subActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[#5C110F] dark:bg-[#F0B4B1]"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
