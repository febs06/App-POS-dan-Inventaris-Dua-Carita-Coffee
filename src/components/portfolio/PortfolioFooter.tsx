"use client";

import Link from "next/link";
import { MessageCircle, MapPin, Lock } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

export default function PortfolioFooter() {
  return (
    <footer className="bg-[#340807] text-[#D4C1B6] border-t border-white/10 py-12 sm:py-14 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        {/* Brand Identity */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-[#F9F6F2] p-1 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Logo Dua Carita Coffee"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="font-display font-bold text-base text-[#FBF7F2] tracking-tight block">
                Dua Carita Coffee
              </span>
              <span className="text-[11px] text-[#C7B0A4] block">
                Choose your carita. Every Carita tells a different story.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#DFC8BC]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>Bandung, Jawa Barat, Indonesia</span>
          </div>
        </div>

        {/* Contact & Internal POS Access */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium">
          <a
            href="https://www.instagram.com/duacaritacoffee"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#FBF7F2] hover:text-[#DFC8BC] transition-colors"
          >
            <InstagramIcon className="h-4 w-4" />
            <span>@duacaritacoffee</span>
          </a>

          <a
            href="https://wa.me/6282119718463"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#FBF7F2] hover:text-[#DFC8BC] transition-colors tabular-nums"
          >
            <MessageCircle className="h-4 w-4" />
            <span>+62 821-1971-8463</span>
          </a>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 text-[#E6D6CD] hover:bg-white/10 hover:text-white transition-colors"
          >
            <Lock className="h-3 w-3" />
            <span>Masuk POS</span>
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto pt-8 mt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#B89F93]">
        <p>&copy; {new Date().getFullYear()} Dua Carita Coffee. Diseduh dengan hati di Kota Bandung.</p>
        <p>Pop-Up Booth &amp; Coffee Catering</p>
      </div>
    </footer>
  );
}
