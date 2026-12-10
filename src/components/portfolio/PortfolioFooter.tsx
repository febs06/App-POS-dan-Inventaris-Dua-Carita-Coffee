import Link from "next/link";
import { MapPin, Lock, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

export default function PortfolioFooter() {
  return (
    <footer className="bg-[#1C0303] text-[#FBF7F4] pt-16 pb-12 px-5 sm:px-10 border-t border-white/10">
      <div className="max-w-[1340px] mx-auto space-y-10">
        <div className="border-b border-white/10 pb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-3">
            <span className="font-serif italic text-xl sm:text-2xl text-[#EBDAD3] block">
              The Carita continues.
            </span>
            <p className="font-display font-bold text-3xl sm:text-5xl tracking-[-0.02em] text-white">
              Dua Carita Coffee<sup className="text-sm font-normal ml-1 opacity-70">TM</sup>
            </p>
            <p className="text-xs sm:text-sm text-[#D4BEB5]">
              Meracik Rasa &amp; Carita Dalam Setiap Tegukan • Based In Bandung
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#EBDAD3]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              <span>Bandung, Indonesia</span>
            </span>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>@duacaritacoffee</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Masuk POS</span>
            </Link>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-white/45 pb-6 sm:pb-0">
          <span>© 2026 Dua Carita Coffee. Seluruh hak cipta dilindungi.</span>
          <div className="flex items-center gap-5">
            <a href="#cerita" className="hover:text-white transition-colors">
              Carita
            </a>
            <a href="#menu" className="hover:text-white transition-colors">
              Menu
            </a>
            <a href="#event" className="hover:text-white transition-colors">
              Jejak
            </a>
            <a href="#kolaborasi" className="hover:text-white transition-colors">
              Wedding
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
