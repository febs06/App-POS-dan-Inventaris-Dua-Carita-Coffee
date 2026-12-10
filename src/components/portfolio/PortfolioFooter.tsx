import Link from "next/link";
import { MapPin, Lock, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

export default function PortfolioFooter() {
  return (
    <footer className="bg-[#1B0303] text-[#FBF7F4] pt-12 pb-10 sm:pt-16 sm:pb-12 px-5 sm:px-8 border-t border-white/10">
      <div className="max-w-[1280px] mx-auto space-y-8 sm:space-y-10">
        <div className="border-b border-white/10 pb-8 sm:pb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-3xl sm:text-5xl tracking-[-0.02em] text-white">
              The{" "}
              <span className="inline-block font-normal">
                <span className="font-script text-[1.42em] leading-none -mr-1">C</span>
                <span className="font-serif italic text-[1.06em]">arita</span>
              </span>{" "}
              continues.
            </h2>
            <p className="text-xs sm:text-sm text-[#EBD8D0]">
              Satu Carita telah dimulai. Namun perjalanan ini belum selesai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#EBD8D0]">
            <span className="inline-flex items-center gap-1.5 py-1.5">
              <MapPin className="h-3.5 w-3.5" />
              <span>Based In Bandung</span>
            </span>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-2 hover:text-white transition-colors"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>@duacaritacoffee</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 py-2 hover:text-white transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Masuk POS</span>
            </Link>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-white/55 pb-4 sm:pb-0">
          <span className="leading-relaxed">
            © 2026 Dua Carita Coffee™ • Meracik Rasa &amp; Carita
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a href="#cerita" className="py-2 hover:text-white transition-colors">
              Chapter 01
            </a>
            <a href="#menu" className="py-2 hover:text-white transition-colors">
              Our Menu
            </a>
            <a href="#event" className="py-2 hover:text-white transition-colors">
              Bazaar
            </a>
            <a href="#kolaborasi" className="py-2 hover:text-white transition-colors">
              Wedding
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
