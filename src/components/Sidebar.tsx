"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingCart,
  ShoppingBag,
  Boxes,
  Wallet,
  Settings,
  LogOut,
  Coffee,
  type LucideIcon,
} from "lucide-react";

export interface NavSubLink {
  href: string;
  label: string;
}

export interface NavGroup {
  id: string;
  label: string;
  mobileLabel: string;
  href: string;
  icon: LucideIcon;
  subLinks: NavSubLink[];
  ownerOnly?: boolean;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "kasir",
    label: "Kasir",
    mobileLabel: "Kasir",
    href: "/pos",
    icon: ShoppingCart,
    subLinks: [],
  },
  {
    id: "pesanan",
    label: "Pesanan",
    mobileLabel: "Pesanan",
    href: "/bazaar-orders",
    icon: ShoppingBag,
    subLinks: [
      { href: "/bazaar-orders", label: "Booth" },
      { href: "/po", label: "Pre-Order" },
    ],
  },
  {
    id: "menu-stok",
    label: "Menu & Stok",
    mobileLabel: "Stok",
    href: "/stock",
    icon: Boxes,
    ownerOnly: true,
    subLinks: [
      { href: "/stock", label: "Bahan & Stok" },
      { href: "/products", label: "Produk" },
    ],
  },
  {
    id: "keuangan",
    label: "Keuangan",
    mobileLabel: "Keuangan",
    href: "/finance",
    icon: Wallet,
    ownerOnly: true,
    subLinks: [
      { href: "/dashboard", label: "Ringkasan" },
      { href: "/finance", label: "Buku Kas" },
      { href: "/reports", label: "Laporan" },
      { href: "/analytics", label: "Analitik" },
    ],
  },
  {
    id: "pengaturan",
    label: "Pengaturan",
    mobileLabel: "Pengaturan",
    href: "/events",
    icon: Settings,
    ownerOnly: true,
    subLinks: [
      { href: "/events", label: "Event" },
      { href: "/customers", label: "Pelanggan" },
      { href: "/suppliers", label: "Supplier" },
      { href: "/vouchers", label: "Voucher" },
      { href: "/settings", label: "Toko" },
    ],
  },
];

export function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getActiveNavGroup(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find(
    (group) =>
      isRouteActive(pathname, group.href) ||
      group.subLinks.some((sub) => isRouteActive(pathname, sub.href))
  );
}

const PAGE_TITLES: Record<string, string> = {
  "/pos": "Kasir",
  "/bazaar-orders": "Pesanan Booth",
  "/po": "Pre-Order",
  "/stock": "Bahan & Stok",
  "/products": "Produk",
  "/dashboard": "Ringkasan",
  "/finance": "Buku Kas",
  "/reports": "Laporan",
  "/analytics": "Analitik",
  "/events": "Event",
  "/customers": "Pelanggan",
  "/suppliers": "Supplier",
  "/vouchers": "Voucher",
  "/settings": "Pengaturan Toko",
};

export function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  const matched = Object.keys(PAGE_TITLES).find((key) =>
    pathname.startsWith(`${key}/`)
  );
  return matched ? PAGE_TITLES[matched] : "Dua Carita Coffee";
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [storeSetting, setStoreSetting] = useState<{
    storeName: string;
    tagline: string | null;
    logoUrl: string | null;
  }>({
    storeName: "Dua Carita Coffee",
    tagline: "Bazaar & Pre-Order",
    logoUrl: null,
  });

  const [activeCashier, setActiveCashier] = useState<{
    id: string;
    name: string;
    role: string;
  } | null>(null);

  const role = activeCashier?.role?.trim().toUpperCase();
  const isOwner = role === "OWNER" || role === "MANAGER";

  const visibleGroups = NAV_GROUPS.filter((group) => !group.ownerOnly || isOwner);
  const activeGroup = getActiveNavGroup(pathname);

  const loadSettings = () => {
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
    loadSettings();
    loadCashier();

    const handleSettingsUpdated = () => loadSettings();
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "store_settings") loadSettings();
    };
    const handleCashierUpdated = () => loadCashier();

    window.addEventListener("store-settings-updated", handleSettingsUpdated);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("cashier-updated", handleCashierUpdated);

    return () => {
      window.removeEventListener(
        "store-settings-updated",
        handleSettingsUpdated
      );
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("cashier-updated", handleCashierUpdated);
    };
  }, []);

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

  return (
    <>
      {/* Desktop Fixed Flat Sidebar (md+) */}
      <aside
        aria-label="Navigasi Utama"
        className="hidden md:flex fixed inset-y-0 left-0 z-30 w-[220px] flex-col bg-white dark:bg-[#161111] border-r border-black/[0.08] dark:border-white/[0.08] no-print"
      >
        {/* Brand Header (aligned to TopNav h-14) */}
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-black/[0.08] dark:border-white/[0.08] shrink-0">
          <Link
            href={isOwner ? "/dashboard" : "/pos"}
            className="flex items-center gap-2.5 min-w-0 group"
          >
            {storeSetting.logoUrl ? (
              <img
                src={storeSetting.logoUrl}
                alt={storeSetting.storeName}
                className="h-8 w-8 rounded-md object-cover border border-black/[0.08] dark:border-white/[0.1] bg-white shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded-md bg-[#340807] text-white flex items-center justify-center shrink-0">
                <Coffee className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <span className="font-display font-semibold text-[13px] tracking-tight text-[#1B1412] dark:text-[#F5EFE6] block truncate leading-tight">
                {storeSetting.storeName}
              </span>
              <span className="text-[11px] text-[#786D68] dark:text-[#9E9088] block truncate leading-tight">
                {storeSetting.tagline || "Bazaar & Pre-Order"}
              </span>
            </div>
          </Link>
        </div>

        {/* 5 Primary Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {visibleGroups.map((group) => {
            const Icon = group.icon;
            const isGroupActive = activeGroup?.id === group.id;

            return (
              <div key={group.id}>
                <Link
                  href={group.href}
                  aria-current={isGroupActive ? "page" : undefined}
                  className={`relative flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                    isGroupActive
                      ? "bg-[#5C110F]/[0.08] dark:bg-[#5C110F]/25 text-[#5C110F] dark:text-[#F0B4B1] font-semibold"
                      : "text-[#574C47] dark:text-[#B5A8A0] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-[#1B1412] dark:hover:text-[#F5EFE6] font-medium"
                  }`}
                >
                  {isGroupActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#5C110F] dark:bg-[#F0B4B1]"
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{group.label}</span>
                </Link>

                {/* Sub-links shown compactly indented ONLY under active group */}
                {isGroupActive && group.subLinks.length > 0 && (
                  <div className="mt-0.5 ml-5 pl-3 border-l border-black/[0.08] dark:border-white/[0.08] space-y-0.5 py-0.5">
                    {group.subLinks.map((sub) => {
                      const subActive = isRouteActive(pathname, sub.href);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          aria-current={subActive ? "page" : undefined}
                          className={`block px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                            subActive
                              ? "text-[#5C110F] dark:text-[#F0B4B1] bg-[#5C110F]/[0.05] dark:bg-[#5C110F]/15 font-semibold"
                              : "text-[#786D68] dark:text-[#9E9088] hover:text-[#1B1412] dark:hover:text-[#F5EFE6] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                          }`}
                        >
                          {sub.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Quiet Cashier Info + Logout at Bottom */}
        <div className="p-3 border-t border-black/[0.08] dark:border-white/[0.08] shrink-0">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6] truncate leading-tight">
                {activeCashier?.name || "Kasir"}
              </div>
              <div className="text-[11px] text-[#786D68] dark:text-[#9E9088] truncate leading-tight mt-0.5">
                {activeCashier?.role || "Shift"}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar / Ganti Akun"
              aria-label="Keluar dari akun"
              className="h-8 w-8 rounded-md text-[#786D68] dark:text-[#9E9088] hover:text-[#5C110F] dark:hover:text-[#F0B4B1] hover:bg-[#5C110F]/[0.08] dark:hover:bg-[#5C110F]/25 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Flat Sticky Bottom Tab Bar (< md) */}
      <nav
        aria-label="Navigasi Bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white dark:bg-[#161111] border-t border-black/[0.08] dark:border-white/[0.08] flex items-stretch no-print"
      >
        {visibleGroups.map((group) => {
          const Icon = group.icon;
          const isGroupActive = activeGroup?.id === group.id;

          return (
            <Link
              key={group.id}
              href={group.href}
              aria-current={isGroupActive ? "page" : undefined}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-none px-1 transition-colors ${
                isGroupActive
                  ? "text-[#5C110F] dark:text-[#F0B4B1] font-semibold"
                  : "text-[#786D68] dark:text-[#9E9088] hover:text-[#1B1412] dark:hover:text-[#F5EFE6] font-medium"
              }`}
            >
              {isGroupActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-0 h-[2px] bg-[#5C110F] dark:bg-[#F0B4B1]"
                />
              )}
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="text-[10px] leading-tight truncate max-w-full">
                {group.mobileLabel}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
