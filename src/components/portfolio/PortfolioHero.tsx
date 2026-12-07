import { ArrowRight, MapPin } from "lucide-react";

export default function PortfolioHero() {
  return (
    <section className="relative bg-[#340807] text-[#FBF7F2] pt-28 pb-16 sm:pt-36 sm:pb-24 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline & CTAs */}
          <div className="lg:col-span-7 space-y-7">
            {/* Location Eyebrow */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.06] text-[11px] font-semibold tracking-wider uppercase text-[#E8D8CE]">
              <MapPin className="h-3.5 w-3.5 text-[#E8D8CE] shrink-0" />
              <span>Bandung Pop-Up Coffee &bull; Est. 2026</span>
            </div>

            {/* Main Brand Quote Headline */}
            <div className="space-y-3">
              <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[56px] leading-[1.08] tracking-tight text-[#FBF7F2]">
                Choose your carita.
                <span className="block text-[#DFC8BC] font-medium mt-1.5">
                  Every Carita tells a different story.
                </span>
              </h1>
            </div>

            {/* Grounded Narrative */}
            <p className="text-sm sm:text-base text-[#D4C1B6] leading-relaxed max-w-xl">
              Dua Carita Coffee meracik kopi susu gula aren murni, signature segar, dan pilihan non-coffee lembut yang selalu diseduh fresh dari satu panggung bazaar kampus ke festival berikutnya di Kota Bandung.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#menu"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#F9F6F2] hover:bg-white text-[#340807] font-display font-semibold text-xs sm:text-sm tracking-tight transition-colors"
              >
                <span>Lihat Daftar Menu</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#event"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/25 hover:border-white/50 hover:bg-white/[0.06] text-[#FBF7F2] font-semibold text-xs sm:text-sm transition-colors"
              >
                <span>Rekam Jejak Event</span>
              </a>
            </div>

            {/* Quiet Editorial Spec Bar */}
            <div className="pt-8 mt-4 border-t border-white/15 grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <p className="font-display font-bold text-xl sm:text-2xl text-[#FBF7F2] tabular-nums">
                  07
                </p>
                <p className="text-[11px] sm:text-xs text-[#C7B0A4] mt-0.5">
                  Varian Menu Aktif
                </p>
              </div>
              <div>
                <p className="font-display font-bold text-xl sm:text-2xl text-[#FBF7F2] tabular-nums">
                  3 Ukuran
                </p>
                <p className="text-[11px] sm:text-xs text-[#C7B0A4] mt-0.5">
                  Cup, 250 ML &amp; 1 L
                </p>
              </div>
              <div>
                <p className="font-display font-bold text-xl sm:text-2xl text-[#FBF7F2] tabular-nums">
                  100%
                </p>
                <p className="text-[11px] sm:text-xs text-[#C7B0A4] mt-0.5">
                  Gula Aren Murni
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Crisp Framed Product Photography Showcase */}
          <div className="lg:col-span-5 space-y-3">
            {/* Main Poster Frame */}
            <div className="bg-[#F9F6F2] rounded-[24px] p-2.5 sm:p-3 text-[#1B1412] shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
              <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[18px] bg-[#EFECE8]">
                <img
                  src="/products/dua-carita-signature.jpg"
                  alt="Dua Carita Signature"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="pt-3 px-1.5 pb-1 flex items-end justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#5C110F] block">
                    Our Signature Carita
                  </span>
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#1B1412] leading-snug">
                    Dua Carita Signature
                  </h2>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-[#786D68] block">Mulai dari</span>
                  <span className="font-sans font-bold text-sm sm:text-base text-[#5C110F] tabular-nums">
                    Rp 10.000
                  </span>
                </div>
              </div>
            </div>

            {/* Secondary Two-Up Framed Thumbnails */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#F9F6F2] rounded-[20px] p-2 text-[#1B1412] flex items-center gap-2.5">
                <img
                  src="/products/aren-latte.jpg"
                  alt="Aren Latte"
                  className="h-14 w-14 rounded-xl object-cover shrink-0 bg-[#EFECE8]"
                />
                <div className="min-w-0">
                  <p className="font-display font-semibold text-xs text-[#1B1412] truncate">
                    Aren Latte
                  </p>
                  <p className="text-[11px] text-[#5C110F] font-semibold tabular-nums mt-0.5">
                    Rp 13.000
                  </p>
                </div>
              </div>

              <div className="bg-[#F9F6F2] rounded-[20px] p-2 text-[#1B1412] flex items-center gap-2.5">
                <img
                  src="/products/matcha-latte.jpg"
                  alt="Matcha Latte"
                  className="h-14 w-14 rounded-xl object-cover shrink-0 bg-[#EFECE8]"
                />
                <div className="min-w-0">
                  <p className="font-display font-semibold text-xs text-[#1B1412] truncate">
                    Matcha Latte
                  </p>
                  <p className="text-[11px] text-[#5C110F] font-semibold tabular-nums mt-0.5">
                    Rp 16.000
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
