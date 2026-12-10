"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, Lock, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const NAV_SECTIONS = [
  { id: "top", code: "00", label: "Beranda", href: "#top" },
  { id: "cerita", code: "01", label: "Cerita", href: "#cerita" },
  { id: "menu", code: "02", label: "Menu", href: "#menu" },
  { id: "event", code: "03", label: "Event", href: "#event" },
  { id: "kolaborasi", code: "04", label: "Kolaborasi", href: "#kolaborasi" },
];

export default function PortfolioNav() {
  const [activeId, setActiveId] = useState("top");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sectionEls = NAV_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Desktop Vertical Side Navigation Rail (Monument Broadcast Index) */}
      <aside
        aria-label="Navigasi Samping"
        className="hidden lg:flex fixed top-0 left-0 bottom-0 z-50 w-16 bg-[#140908] border-r border-white/10 flex-col items-center justify-between py-5 select-none"
      >
        {/* Top Brand Mark */}
        <a
          href="#top"
          className="group flex flex-col items-center gap-2"
          title="Dua Carita Coffee"
        >
          <div className="h-10 w-10 rounded-full bg-white p-1 border border-white/20 overflow-hidden transition-transform duration-300 group-hover:scale-105">
            <img
              src="/logo.png"
              alt="Dua Carita Coffee"
              className="h-full w-full object-contain"
            />
          </div>
        </a>

        {/* Middle Vertical Index Links */}
        <nav className="flex flex-col items-center gap-4">
          {NAV_SECTIONS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className="group relative flex flex-col items-center py-1.5 px-2 transition-colors"
                title={item.label}
              >
                <span
                  className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full transition-all duration-300 ${
                    isActive
                      ? "h-6 bg-[#D94B26]"
                      : "h-0 bg-white/40 group-hover:h-3"
                  }`}
                />
                <span
                  className={`font-condensed text-xs font-bold tracking-widest transition-colors ${
                    isActive
                      ? "text-[#D94B26]"
                      : "text-white/45 group-hover:text-white"
                  }`}
                >
                  {item.code}
                </span>
                {/* Hover Flyout Label */}
                <span className="pointer-events-none opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute left-16 whitespace-nowrap bg-[#140908] text-[#F9F6F2] border border-white/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest shadow-xl">
                  {item.label}
                </span>
              </a>
            );
          })}
        </nav>

        {/* Bottom Vertical POS Shortcut */}
        <div className="flex flex-col items-center gap-3">
          <Link
            href="/login"
            title="Masuk Sistem POS"
            className="h-10 w-10 rounded-full border border-white/15 bg-white/[0.04] hover:bg-[#D94B26] hover:border-[#D94B26] text-white/75 hover:text-white flex items-center justify-center transition-colors"
          >
            <Lock className="h-4 w-4" />
          </Link>
        </div>
      </aside>

      {/* Top Editorial Utility Bar */}
      <header
        className={`fixed top-0 left-0 lg:left-16 right-0 z-40 transition-colors duration-300 ${
          scrolled
            ? "bg-[#140908]/92 backdrop-blur-md border-b border-white/10"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="Dua Carita Coffee"
              className="h-8 w-8 rounded-full bg-white p-0.5 object-contain lg:hidden shrink-0"
            />
            <span className="font-condensed text-lg sm:text-xl font-extrabold uppercase tracking-[0.14em] text-[#F9F6F2] truncate">
              Dua Carita Coffee
            </span>
            <span className="hidden md:inline-block h-1.5 w-1.5 rounded-full bg-[#D94B26]" />
            <span className="hidden md:inline text-[11px] font-medium uppercase tracking-[0.18em] text-white/55">
              Bandung
            </span>
          </a>

          <div className="hidden sm:flex items-center gap-5">
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75 hover:text-white transition-colors"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>@duacaritacoffee</span>
              <ArrowUpRight className="h-3 w-3 text-[#D94B26]" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-white/20 hover:border-[#D94B26] hover:bg-[#D94B26] text-xs font-semibold uppercase tracking-wider text-white transition-colors"
            >
              <Lock className="h-3 w-3" />
              <span>POS</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="sm:hidden h-9 w-9 rounded-full border border-white/20 bg-white/[0.06] text-white flex items-center justify-center"
            aria-label="Buka Navigasi"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="sm:hidden bg-[#140908] border-b border-white/10 px-5 py-5 space-y-2">
            {NAV_SECTIONS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between py-2.5 border-b border-white/[0.08] text-sm font-semibold text-white/90"
              >
                <span className="flex items-center gap-3">
                  <span className="font-condensed text-xs font-bold text-[#D94B26]">
                    {item.code}
                  </span>
                  <span className="uppercase tracking-wider">{item.label}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/40" />
              </a>
            ))}
            <div className="pt-3 flex items-center justify-between gap-3">
              <a
                href="https://www.instagram.com/duacaritacoffee"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-medium text-white/75"
              >
                <InstagramIcon className="h-4 w-4 text-[#D94B26]" />
                <span>@duacaritacoffee</span>
              </a>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D94B26] text-white text-xs font-bold uppercase tracking-wider"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Masuk POS</span>
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
