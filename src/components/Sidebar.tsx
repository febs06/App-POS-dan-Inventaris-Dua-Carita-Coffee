"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  CalendarDays,
  UtensilsCrossed,
  Users,
  Boxes,
  TicketPercent,
  FileText,
  BarChart3,
  Clock,
  Store,
  Settings,
  UserCheck,
  Lock,
  Truck,
  Wallet,
  ShoppingBag,
  LogOut,
  X,
  Coffee,
  LayoutGrid,
  Compass,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

// Bottom Floating Dock — Kasir Mode
const KASIR_DOCK_ITEMS = [
  { href: "/pos", label: "Kasir", icon: ShoppingCart },
  { href: "/bazaar-orders", label: "Pesanan", icon: ShoppingBag },
  { href: "/po", label: "Pre-Order", icon: Clock },
  { href: "/finance", label: "Kas", icon: Wallet },
];

// Bottom Floating Dock — Inventaris Mode
const INVENTARIS_DOCK_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/stock", label: "Stok", icon: Boxes },
  { href: "/products", label: "Produk", icon: UtensilsCrossed },
  { href: "/finance", label: "Keuangan", icon: Wallet },
  { href: "/reports", label: "Laporan", icon: FileText },
];

// Secondary Routes (Accessible from Slim Floating Left Rail + Popover + Mobile Drawer)
const SECONDARY_ROUTES = [
  { href: "/events", label: "Event", description: "Kelola bazaar & jadwal", icon: CalendarDays },
  { href: "/suppliers", label: "Supplier", description: "Data pemasok bahan", icon: Truck },
  { href: "/customers", label: "Pelanggan", description: "Riwayat pelanggan PO", icon: Users },
  { href: "/vouchers", label: "Voucher", description: "Promo & kode diskon", icon: TicketPercent },
  { href: "/analytics", label: "Analitik", description: "Grafik & performa", icon: BarChart3 },
  { href: "/settings", label: "Pengaturan", description: "Profil toko & akun", icon: Settings },
];

const INVENTARIS_SECTIONS = [
  {
    title: "Operasional & Stok",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/stock", label: "Stok & Resep", icon: Boxes },
      { href: "/products", label: "Produk & Kategori", icon: UtensilsCrossed },
      { href: "/suppliers", label: "Supplier", icon: Truck },
      { href: "/events", label: "Event / Bazaar", icon: CalendarDays },
    ],
  },
  {
    title: "Keuangan & Laporan",
    items: [
      { href: "/finance", label: "Keuangan", icon: Wallet },
      { href: "/reports", label: "Laporan", icon: FileText },
      { href: "/analytics", label: "Analitik", icon: BarChart3 },
    ],
  },
  {
    title: "Pelanggan & Sistem",
    items: [
      { href: "/customers", label: "Pelanggan", icon: Users },
      { href: "/vouchers", label: "Voucher", icon: TicketPercent },
      { href: "/settings", label: "Pengaturan", icon: Settings },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Dual-mode state: "kasir" vs "inventaris"
  const [appMode, setAppMode] = useState<"kasir" | "inventaris">("kasir");

  const [storeSetting, setStoreSetting] = useState<{
    storeName: string;
    tagline: string | null;
    logoUrl: string | null;
  }>({
    storeName: "Dua Carita Coffee",
    tagline: "Bazaar & Pre-Order System",
    logoUrl: null,
  });

  const [activeCashier, setActiveCashier] = useState<{
    id: string;
    name: string;
    role: string;
  } | null>(null);

  const role = activeCashier?.role?.trim().toUpperCase();
  const isOwner = role === "OWNER" || role === "MANAGER";

  // Close popover on route change
  useEffect(() => {
    setPopoverOpen(false);
  }, [pathname]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!popoverOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setPopoverOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPopoverOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [popoverOpen]);

  // Sync mode with current pathname or localStorage
  useEffect(() => {
    // Jika role kasir/bukan owner, PAKSA selalu ke mode kasir
    if (activeCashier && !isOwner) {
      setAppMode("kasir");
      localStorage.setItem("app_mode", "kasir");
      return;
    }

    const isKasirRoute = pathname === "/pos" || pathname === "/bazaar-orders";
    const isInventarisRoute =
      pathname === "/dashboard" ||
      pathname === "/stock" ||
      pathname === "/products" ||
      pathname === "/suppliers" ||
      pathname === "/reports" ||
      pathname === "/analytics" ||
      pathname === "/events" ||
      pathname === "/customers" ||
      pathname === "/vouchers" ||
      pathname === "/settings";

    if (isKasirRoute) {
      setAppMode("kasir");
      localStorage.setItem("app_mode", "kasir");
    } else if (isInventarisRoute) {
      setAppMode("inventaris");
      localStorage.setItem("app_mode", "inventaris");
    } else {
      const savedMode = localStorage.getItem("app_mode") as
        | "kasir"
        | "inventaris";
      if (savedMode === "kasir" || savedMode === "inventaris") {
        setAppMode(savedMode);
      }
    }
  }, [pathname, activeCashier, isOwner]);

  const handleSetMode = (mode: "kasir" | "inventaris") => {
    if (mode === "inventaris" && !isOwner) {
      return;
    }

    setAppMode(mode);
    localStorage.setItem("app_mode", mode);
    window.dispatchEvent(new CustomEvent("app-mode-changed", { detail: mode }));

    if (
      mode === "kasir" &&
      pathname !== "/pos" &&
      pathname !== "/bazaar-orders" &&
      pathname !== "/po"
    ) {
      router.push("/pos");
    } else if (
      mode === "inventaris" &&
      (pathname === "/pos" || pathname === "/bazaar-orders")
    ) {
      router.push("/dashboard");
    }
  };

  const loadSettings = async () => {
    try {
      const cached = localStorage.getItem("store_settings");
      if (cached) {
        setStoreSetting(JSON.parse(cached));
      }
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (data && data.storeName) {
        setStoreSetting(data);
        localStorage.setItem("store_settings", JSON.stringify(data));
      }
    } catch (err) {
      console.error("Failed to load settings in sidebar:", err);
    }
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

  useEffect(() => {
    loadSettings();
    loadCashier();

    const handleSettingsUpdated = () => loadSettings();
    const handleCashierUpdated = () => loadCashier();
    const handleModeChanged = (e: Event) => {
      const customEvent = e as CustomEvent<"kasir" | "inventaris">;
      if (customEvent.detail) setAppMode(customEvent.detail);
    };

    window.addEventListener("settings-updated", handleSettingsUpdated);
    window.addEventListener("cashier-updated", handleCashierUpdated);
    window.addEventListener("app-mode-changed", handleModeChanged);

    return () => {
      window.removeEventListener("settings-updated", handleSettingsUpdated);
      window.removeEventListener("cashier-updated", handleCashierUpdated);
      window.removeEventListener("app-mode-changed", handleModeChanged);
    };
  }, []);

  const dockItems =
    !isOwner || appMode === "kasir"
      ? KASIR_DOCK_ITEMS.filter((item) => isOwner || item.href !== "/finance")
      : INVENTARIS_DOCK_ITEMS;

  const isSecondaryActive = SECONDARY_ROUTES.some(
    (route) => route.href === pathname
  );

  return (
    <>
      {/* =====================================================================
          1. SLIM FLOATING LEFT RAIL (Desktop >= lg)
         ===================================================================== */}
      <aside
        ref={popoverRef}
        className="hidden lg:flex fixed left-3.5 top-1/2 -translate-y-1/2 z-40 flex-col items-center no-print"
        aria-label="Navigasi Samping"
      >
        <div className="flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-full bg-[#181413] text-stone-300 border border-white/[0.08] shadow-[0_16px_40px_rgba(24,20,19,0.28)]">
          {/* Mode Switcher (Owner/Manager) or Locked Badge (Kasir) */}
          {isOwner ? (
            <div className="flex flex-col gap-1 p-1 rounded-full bg-white/[0.06]">
              <button
                type="button"
                onClick={() => handleSetMode("kasir")}
                title="Mode Kasir Booth"
                aria-label="Mode Kasir Booth"
                className={`h-9 w-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  appMode === "kasir"
                    ? "bg-[#5C110F] text-white shadow-sm"
                    : "text-stone-400 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <Store className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSetMode("inventaris")}
                title="Mode Inventaris & Back-Office"
                aria-label="Mode Inventaris & Back-Office"
                className={`h-9 w-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  appMode === "inventaris"
                    ? "bg-[#5C110F] text-white shadow-sm"
                    : "text-stone-400 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div
              className="h-9 w-9 rounded-full bg-white/[0.06] text-stone-300 flex items-center justify-center"
              title="Akses Mode Kasir Terkunci"
            >
              <Lock className="h-4 w-4" />
            </div>
          )}

          {/* Secondary Routes Quick Access (Owner/Manager only) */}
          {isOwner && (
            <>
              <div className="w-6 h-px bg-white/10 my-1" />

              {/* Popover Trigger for Full Labeled Secondary Menu */}
              <button
                type="button"
                onClick={() => setPopoverOpen((prev) => !prev)}
                title="Semua Menu Lainnya"
                aria-label="Buka Menu Lainnya"
                aria-expanded={popoverOpen}
                className={`h-9 w-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  popoverOpen || isSecondaryActive
                    ? "bg-[#5C110F] text-white shadow-sm"
                    : "text-stone-400 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <Compass className="h-4 w-4" />
              </button>

              {/* Direct Quick Icon Shortcuts to Every Secondary Route */}
              {SECONDARY_ROUTES.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    className={`h-9 w-9 rounded-full flex items-center justify-center transition ${
                      active
                        ? "bg-[#5C110F] text-white shadow-sm"
                        : "text-stone-400 hover:text-white hover:bg-white/[0.08]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </Link>
                );
              })}
            </>
          )}

          <div className="w-6 h-px bg-white/10 my-1" />

          {/* Quick Logout */}
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar / Ganti Akun"
            aria-label="Keluar dari akun"
            className="h-9 w-9 rounded-full text-stone-400 hover:text-white hover:bg-[#5C110F] flex items-center justify-center transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Floating Secondary Routes Popover (Desktop >= lg) */}
        {isOwner && popoverOpen && (
          <div className="absolute left-[68px] top-1/2 -translate-y-1/2 w-64 rounded-[24px] bg-[#181413] text-stone-100 border border-white/[0.1] shadow-[0_20px_50px_rgba(24,20,19,0.4)] p-3">
            <div className="flex items-center justify-between px-2.5 pb-2.5 mb-2 border-b border-white/[0.08]">
              <div>
                <p className="font-display font-semibold text-xs text-white">
                  Menu Tambahan
                </p>
                <p className="text-[11px] text-stone-400">
                  Operasional & Pengaturan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                className="h-7 w-7 rounded-full text-stone-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition cursor-pointer"
                aria-label="Tutup Menu"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              {SECONDARY_ROUTES.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setPopoverOpen(false)}
                    className={`flex items-center gap-3 px-2.5 py-2 rounded-2xl transition ${
                      active
                        ? "bg-[#5C110F] text-white"
                        : "text-stone-300 hover:bg-white/[0.07] hover:text-white"
                    }`}
                  >
                    <span
                      className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-white/15 text-white"
                          : "bg-white/[0.05] text-stone-400"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-display font-medium text-xs block truncate">
                        {item.label}
                      </span>
                      <span
                        className={`text-[11px] block truncate ${
                          active ? "text-white/75" : "text-stone-400"
                        }`}
                      >
                        {item.description}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* =====================================================================
          2. BOTTOM FLOATING DARK DOCK (Desktop & Mobile)
         ===================================================================== */}
      <nav
        aria-label="Navigasi Utama"
        className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-20px)] no-print"
      >
        <div className="flex items-center gap-0.5 sm:gap-1 p-1 sm:p-1.5 rounded-full bg-[#181413]/95 backdrop-blur-xl text-stone-300 border border-white/[0.1] shadow-[0_12px_36px_rgba(24,20,19,0.34)] overflow-x-auto no-scrollbar">
          {dockItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-full text-[11px] sm:text-xs font-display font-medium whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? "bg-[#5C110F] text-white shadow-sm"
                    : "text-stone-300 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* =====================================================================
          3. MOBILE SLIDE-OVER DRAWER (< lg)
         ===================================================================== */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs lg:hidden no-print"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-72 max-w-[85vw] flex flex-col justify-between bg-[#181413] text-stone-100 border-r border-white/[0.08] transition-transform duration-300 ease-in-out lg:hidden no-print ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Menu Mobile"
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Drawer Brand Header */}
          <div className="h-16 flex items-center justify-between gap-2 px-4 border-b border-white/[0.08] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {storeSetting.logoUrl ? (
                <img
                  src={storeSetting.logoUrl}
                  alt={storeSetting.storeName}
                  className="h-9 w-9 rounded-full object-cover border border-white/15 bg-white shrink-0"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-[#5C110F] flex items-center justify-center text-white shrink-0">
                  <Coffee className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <span className="font-display font-semibold text-sm text-white truncate block">
                  {storeSetting.storeName || "Dua Carita Coffee"}
                </span>
                <span className="text-[11px] text-stone-400 truncate block">
                  {!isOwner
                    ? "Mode Kasir"
                    : appMode === "kasir"
                      ? "Mode Kasir"
                      : "Mode Inventaris"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 rounded-full bg-white/[0.06] text-stone-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Tutup Menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Switcher (Owner/Manager) or Locked Info (Kasir) */}
          <div className="p-3 border-b border-white/[0.08] shrink-0">
            {!isOwner ? (
              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-xs">
                <div className="h-8 w-8 rounded-xl bg-[#5C110F]/30 text-stone-200 flex items-center justify-center shrink-0">
                  <Lock className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <span className="font-display font-semibold text-white block truncate">
                    Akses Kasir POS
                  </span>
                  <span className="text-[11px] text-stone-400 block truncate">
                    Operasional Booth Bazaar
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 p-1 rounded-full bg-white/[0.06] text-xs font-display font-medium">
                <button
                  type="button"
                  onClick={() => {
                    handleSetMode("kasir");
                    onClose?.();
                  }}
                  className={`py-2 px-3 rounded-full transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    appMode === "kasir"
                      ? "bg-[#5C110F] text-white shadow-xs"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>Kasir</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSetMode("inventaris");
                    onClose?.();
                  }}
                  className={`py-2 px-3 rounded-full transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    appMode === "inventaris"
                      ? "bg-[#5C110F] text-white shadow-xs"
                      : "text-stone-400 hover:text-white"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Inventaris</span>
                </button>
              </div>
            )}
          </div>

          {/* Drawer Navigation List */}
          <div className="p-3 space-y-4 overflow-y-auto flex-1">
            {!isOwner || appMode === "kasir" ? (
              <div className="space-y-1">
                <div className="px-3 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Menu Kasir
                </div>
                {KASIR_DOCK_ITEMS.filter(
                  (item) => isOwner || item.href !== "/finance"
                ).map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition ${
                        isActive
                          ? "bg-[#5C110F] text-white font-semibold"
                          : "text-stone-300 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              INVENTARIS_SECTIONS.map((sec) => (
                <div key={sec.title} className="space-y-1">
                  <div className="px-3 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    {sec.title}
                  </div>
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`flex items-center gap-3 px-3 py-2 rounded-2xl text-sm font-medium transition ${
                          isActive
                            ? "bg-[#5C110F] text-white font-semibold"
                            : "text-stone-300 hover:bg-white/[0.07] hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Drawer Cashier Footer */}
        <div className="p-3 border-t border-white/[0.08] shrink-0">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.05] border border-white/[0.06] text-xs">
            <div className="min-w-0 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-[#5C110F] text-white flex items-center justify-center shrink-0">
                <UserCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-semibold text-white text-xs truncate">
                  {activeCashier ? activeCashier.name : "Kasir Booth"}
                </div>
                <div className="text-[11px] text-stone-400 uppercase tracking-wider truncate">
                  {activeCashier ? activeCashier.role : "Shift Kasir"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="h-8 w-8 rounded-full text-stone-400 hover:text-white hover:bg-[#5C110F] flex items-center justify-center transition shrink-0 cursor-pointer"
              title="Keluar (Logout)"
              aria-label="Keluar"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
