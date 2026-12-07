"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, ArrowUpRight, Lock } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const NAV_LINKS = [
  { href: "#cerita", label: "Cerita" },
  { href: "#menu", label: "Menu" },
  { href: "#event", label: "Event" },
  { href: "#kolaborasi", label: "Kolaborasi" },
];

export default function PortfolioNav() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 32);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <div
        className={`max-w-6xl mx-auto rounded-full px-4 sm:px-6 py-2.5 transition-all duration-300 pointer-events-auto flex items-center justify-between ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md border border-black/[0.08] text-[#1B1412] shadow-[0_8px_28px_rgba(27,20,18,0.08)]"
            : "bg-[#340807]/85 backdrop-blur-md border border-white/15 text-[#FBF7F2]"
        }`}
      >
        {/* Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div
            className={`h-9 w-9 rounded-full p-1 flex items-center justify-center border transition-colors ${
              isScrolled
                ? "bg-[#340807] border-[#340807]/10"
                : "bg-[#F9F6F2] border-white/20"
            }`}
          >
            <img
              src="/logo.png"
              alt="Logo Dua Carita Coffee"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <span
              className={`font-display font-bold text-sm sm:text-[15px] tracking-tight block ${
                isScrolled ? "text-[#1B1412]" : "text-[#FBF7F2]"
              }`}
            >
              Dua Carita
            </span>
            <span
              className={`text-[10px] font-medium tracking-wider uppercase block ${
                isScrolled ? "text-[#786D68]" : "text-[#D6C5BC]"
              }`}
            >
              Coffee &bull; Bandung
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-7 text-xs font-semibold tracking-wide"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`transition-colors py-1 ${
                isScrolled
                  ? "text-[#574C47] hover:text-[#5C110F]"
                  : "text-[#E6D6CD] hover:text-white"
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Actions: Instagram + Quiet POS Login */}
        <div className="hidden md:flex items-center gap-2.5">
          <a
            href="https://www.instagram.com/duacaritacoffee"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              isScrolled
                ? "text-[#574C47] hover:text-[#5C110F] hover:bg-[#F7F5F2]"
                : "text-[#E6D6CD] hover:text-white hover:bg-white/10"
            }`}
          >
            <InstagramIcon className="h-3.5 w-3.5" />
            <span>@duacaritacoffee</span>
          </a>

          <Link
            href="/login"
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              isScrolled
                ? "border-black/[0.1] bg-[#F7F5F2] text-[#1B1412] hover:bg-[#5C110F] hover:text-white hover:border-[#5C110F]"
                : "border-white/20 bg-white/10 text-[#FBF7F2] hover:bg-[#F9F6F2] hover:text-[#340807]"
            }`}
          >
            <Lock className="h-3 w-3" />
            <span>Masuk POS</span>
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className={`md:hidden p-2 rounded-full border transition-colors ${
            isScrolled
              ? "border-black/[0.1] bg-[#F7F5F2] text-[#1B1412]"
              : "border-white/20 bg-white/10 text-[#FBF7F2]"
          }`}
          aria-label="Toggle Menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden max-w-6xl mx-auto mt-2 rounded-[24px] bg-white border border-black/[0.08] shadow-[0_16px_40px_rgba(27,20,18,0.14)] p-4 pointer-events-auto">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#1B1412] hover:bg-[#F7F5F2] hover:text-[#5C110F] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-3 pt-3 border-t border-black/[0.08] flex flex-col gap-2">
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#F7F5F2] text-xs font-semibold text-[#1B1412] hover:bg-[#EFECE8] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <InstagramIcon className="h-4 w-4 text-[#5C110F]" />
                <span>@duacaritacoffee</span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#786D68]" />
            </a>
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#340807] hover:bg-[#5C110F] text-xs font-semibold text-[#FBF7F2] transition-colors"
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
