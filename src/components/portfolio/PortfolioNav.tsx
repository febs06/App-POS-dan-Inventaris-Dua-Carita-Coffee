"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, Lock, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const NAV_SECTIONS = [
  { id: "top", code: "00", label: "Beranda", href: "#top" },
  { id: "cerita", code: "01", label: "Carita", href: "#cerita" },
  { id: "menu", code: "02", label: "Menu", href: "#menu" },
  { id: "event", code: "03", label: "Jejak", href: "#event" },
  { id: "kolaborasi", code: "04", label: "Wedding", href: "#kolaborasi" },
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
      {/* Desktop Vertical White Editorial Strip (Inspired by Dua Carita Canva Poster) */}
      <aside
        aria-label="Navigasi Samping"
        className="hidden lg:flex fixed top-0 left-0 bottom-0 z-50 w-16 bg-white border-r border-black/10 flex-col items-center justify-between py-5 select-none"
      >
        <a
          href="#top"
          className="group flex flex-col items-center"
          title="Dua Carita Coffee"
        >
          <div className="h-10 w-10 rounded-full bg-[#3A0706] p-1 border border-black/10 overflow-hidden transition-transform duration-300 group-hover:scale-105">
            <img
              src="/logo.png"
              alt="Dua Carita Coffee"
              className="h-full w-full object-contain"
            />
          </div>
        </a>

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
                      ? "h-6 bg-[#530C0A]"
                      : "h-0 bg-black/25 group-hover:h-3"
                  }`}
                />
                <span
                  className={`font-display text-[11px] font-bold tracking-wider transition-colors ${
                    isActive
                      ? "text-[#530C0A]"
                      : "text-black/35 group-hover:text-black"
                  }`}
                >
                  {item.code}
                </span>
                <span className="pointer-events-none opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 absolute left-16 whitespace-nowrap bg-[#240404] text-[#FBF7F4] border border-white/15 px-3 py-1.5 rounded-full text-[11px] font-medium tracking-wide shadow-xl">
                  {item.label}
                </span>
              </a>
            );
          })}
        </nav>

        <Link
          href="/login"
          title="Masuk Sistem POS"
          className="h-10 w-10 rounded-full border border-black/15 bg-[#F7F3EF] hover:bg-[#530C0A] hover:border-[#530C0A] text-[#3A0706] hover:text-white flex items-center justify-center transition-colors"
        >
          <Lock className="h-4 w-4" />
        </Link>
      </aside>

      {/* Top Subtle Editorial Bar */}
      <header
        className={`fixed top-0 left-0 lg:left-16 right-0 z-40 transition-colors duration-300 ${
          scrolled
            ? "bg-[#240404]/92 backdrop-blur-md border-b border-white/10"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-[1340px] mx-auto px-5 sm:px-10 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="Dua Carita Coffee"
              className="h-8 w-8 rounded-full bg-white p-0.5 object-contain lg:hidden shrink-0"
            />
            <span className="font-display text-sm sm:text-base font-bold tracking-tight text-white truncate">
              Dua Carita Coffee<sup className="text-[9px] font-normal ml-0.5 opacity-70">TM</sup>
            </span>
          </a>

          <div className="hidden sm:flex items-center gap-6">
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#EBDAD3] hover:text-white transition-colors"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>@duacaritacoffee</span>
              <ArrowUpRight className="h-3 w-3 opacity-70" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-white/25 hover:bg-white hover:text-[#3A0706] text-xs font-medium text-white transition-colors"
            >
              <Lock className="h-3 w-3" />
              <span>Masuk POS</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="sm:hidden h-9 w-9 rounded-full border border-white/20 bg-white/[0.08] text-white flex items-center justify-center"
            aria-label="Buka Navigasi"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="sm:hidden bg-[#240404] border-b border-white/10 px-6 py-5 space-y-2">
            {NAV_SECTIONS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between py-2.5 border-b border-white/[0.08] text-sm font-medium text-white/90"
              >
                <span className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-[#DFC4B9]">
                    {item.code}
                  </span>
                  <span>{item.label}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/40" />
              </a>
            ))}
            <div className="pt-3 flex items-center justify-between gap-3">
              <a
                href="https://www.instagram.com/duacaritacoffee"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs text-[#EBDAD3]"
              >
                <InstagramIcon className="h-4 w-4" />
                <span>@duacaritacoffee</span>
              </a>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#3A0706] text-xs font-semibold"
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
