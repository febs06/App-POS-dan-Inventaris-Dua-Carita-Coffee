"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, Lock, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const NAV_LINKS = [
  { id: "cerita", label: "Chapter 01", href: "#cerita" },
  { id: "menu", label: "Our Menu", href: "#menu" },
  { id: "event", label: "Bazaar", href: "#event" },
  { id: "kolaborasi", label: "Wedding", href: "#kolaborasi" },
];

export default function PortfolioNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? "bg-[#220303]/95 backdrop-blur-md border-b border-white/10 py-3"
          : "bg-transparent py-4 sm:py-5"
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Left: Quiet Nav Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-white/75">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className="hover:text-white transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Center: Signature Top-Center (2) Dua Carita Coffee™ Mark (from every IG tile) */}
        <a
          href="#top"
          className="flex items-center gap-2.5 md:mx-auto group"
        >
          <div className="h-8 w-8 rounded-full bg-white p-0.5 shrink-0 transition-transform duration-300 group-hover:scale-105">
            <img
              src="/logo.png"
              alt="Dua Carita Coffee"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white">
            Dua Carita Coffee<sup className="text-[9px] font-normal ml-0.5 opacity-75">TM</sup>
          </span>
        </a>

        {/* Right: IG & Quiet POS Link */}
        <div className="hidden md:flex items-center gap-4">
          <a
            href="https://www.instagram.com/duacaritacoffee"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-white transition-colors"
          >
            <InstagramIcon className="h-3.5 w-3.5" />
            <span>@duacaritacoffee</span>
            <ArrowUpRight className="h-3 w-3 opacity-60" />
          </a>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/25 hover:bg-white hover:text-[#3A0706] text-[11px] font-medium text-white transition-colors"
          >
            <Lock className="h-3 w-3" />
            <span>POS</span>
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden h-9 w-9 rounded-full border border-white/20 bg-white/[0.06] text-white flex items-center justify-center"
          aria-label="Buka Menu"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Menu Panel */}
      {mobileOpen && (
        <div className="md:hidden mt-3 mx-4 rounded-2xl bg-[#1A0303] border border-white/15 p-5 space-y-1 shadow-2xl">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between py-3 border-b border-white/10 text-sm font-medium text-white/95"
            >
              <span>{link.label}</span>
              <ArrowUpRight className="h-4 w-4 text-white/40" />
            </a>
          ))}
          <div className="pt-3 flex items-center justify-between gap-3">
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-white/75"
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
  );
}
