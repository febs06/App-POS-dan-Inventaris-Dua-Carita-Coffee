"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import TopNav from "./TopNav";
import { Coffee } from "lucide-react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isPublicRoute = pathname === "/" || pathname === "/login";

  // Synchronous guard to prevent any flash of restricted routes during client navigation
  const isRestrictedForCashier =
    !isPublicRoute &&
    (() => {
      if (typeof window === "undefined") return false;
      try {
        const saved =
          sessionStorage.getItem("active_cashier") ||
          localStorage.getItem("active_cashier");
        if (!saved) return false;
        const c = JSON.parse(saved);
        const role = c?.role?.trim().toUpperCase();
        const isOwner = role === "OWNER" || role === "MANAGER";
        const KASIR_ALLOWED_ROUTES = ["/pos", "/bazaar-orders", "/po"];
        return !isOwner && !KASIR_ALLOWED_ROUTES.includes(pathname);
      } catch {
        return false;
      }
    })();

  useEffect(() => {
    if (isPublicRoute) {
      setAuthChecking(false);
      setIsAuthenticated(true);
      return;
    }

    const checkAuth = () => {
      try {
        const sessionActive =
          sessionStorage.getItem("active_cashier") ||
          localStorage.getItem("active_cashier");
        if (!sessionActive) {
          setIsAuthenticated(false);
          router.replace("/login");
          return;
        }

        const cashier = JSON.parse(sessionActive);
        const role = cashier?.role?.trim().toUpperCase();
        const isOwner = role === "OWNER" || role === "MANAGER";
        const KASIR_ALLOWED_ROUTES = ["/pos", "/bazaar-orders", "/po"];

        // RBAC Route Guard:
        // Role KASIR atau non-owner DILARANG keras mengakses modul admin, keuangan, stok, dan pengaturan
        if (!isOwner && !KASIR_ALLOWED_ROUTES.includes(pathname)) {
          console.warn(
            `[RBAC] Akses Ditolak: Role "${cashier?.role}" mencoba mengakses "${pathname}". Mengalihkan ke /pos.`
          );
          setIsAuthenticated(false);
          router.replace("/pos");
          return;
        }

        setIsAuthenticated(true);
      } catch {
        setIsAuthenticated(false);
        router.replace("/login");
      } finally {
        setAuthChecking(false);
      }
    };

    checkAuth();

    const handleCashierUpdated = () => {
      checkAuth();
    };

    window.addEventListener("cashier-updated", handleCashierUpdated);
    return () =>
      window.removeEventListener("cashier-updated", handleCashierUpdated);
  }, [pathname, router, isPublicRoute]);

  if (pathname === "/") {
    return (
      <div className="min-h-screen bg-[#15100c] text-[#f7f2ea]">{children}</div>
    );
  }

  if (pathname === "/login") {
    return (
      <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#110D0D] text-[#1B1412] dark:text-[#F5EFE6] flex flex-col">
        {children}
      </div>
    );
  }

  // Show loading splash while verifying session or redirecting unauthorized cashier
  if (authChecking || !isAuthenticated || isRestrictedForCashier) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#110D0D] flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center bg-white dark:bg-[#161111] border border-black/[0.08] dark:border-white/[0.08] rounded-xl px-8 py-9 max-w-xs w-full">
          <div className="h-12 w-12 rounded-lg bg-[#340807] flex items-center justify-center text-white animate-pulse">
            <Coffee className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-[#1B1412] dark:text-[#F5EFE6] text-base tracking-tight">
              Dua Carita Coffee
            </h3>
            <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1">
              Memeriksa otorisasi kasir...
            </p>
          </div>
          <div className="h-1 w-24 bg-[#EFECE8] dark:bg-[#221B1A] rounded-full overflow-hidden mt-1">
            <div className="h-full bg-[#5C110F] rounded-full w-1/2 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#110D0D] text-[#1B1412] dark:text-[#F5EFE6] font-sans md:flex">
      <Sidebar />

      <div
        className="hidden md:block w-[220px] shrink-0"
        aria-hidden="true"
      />

      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <TopNav />

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 pt-6 md:pt-7 pb-20 md:pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}
