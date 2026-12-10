import Link from "next/link";
import { MapPin, Lock, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

export default function PortfolioFooter() {
  return (
    <footer className="bg-[#140908] text-[#F9F6F2] pt-16 pb-12 px-4 sm:px-8 border-t border-white/10">
      <div className="max-w-[1380px] mx-auto space-y-12">
        {/* Monumental Condensed Wordmark */}
        <div className="border-b border-white/10 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-condensed font-extrabold uppercase text-[3.2rem] sm:text-[5.5rem] lg:text-[7.5rem] leading-[0.82] tracking-[-0.025em] text-[#F9F6F2] select-none">
              DUA CARITA<span className="text-[#D94B26]">.</span>
            </p>
            <p className="mt-3 text-xs sm:text-sm text-white/55">
              &ldquo;Choose your carita — Every Carita tells a different story.&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold uppercase tracking-wider text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#D94B26]" />
              <span>Bandung, Indonesia</span>
            </span>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <InstagramIcon className="h-3.5 w-3.5 text-[#D94B26]" />
              <span>@duacaritacoffee</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Lock className="h-3.5 w-3.5 text-[#D94B26]" />
              <span>Kasir POS</span>
            </Link>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-white/40 pb-6 sm:pb-0">
          <span>© 2026 Dua Carita Coffee. Seluruh hak cipta dilindungi.</span>
          <div className="flex items-center gap-4 uppercase tracking-widest">
            <a href="#cerita" className="hover:text-white/80 transition-colors">
              Cerita
            </a>
            <a href="#menu" className="hover:text-white/80 transition-colors">
              Menu
            </a>
            <a href="#event" className="hover:text-white/80 transition-colors">
              Event
            </a>
            <a href="#kolaborasi" className="hover:text-white/80 transition-colors">
              Kolaborasi
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
