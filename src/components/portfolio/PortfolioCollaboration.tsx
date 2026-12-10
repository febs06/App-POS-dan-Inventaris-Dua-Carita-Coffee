import { MessageSquare, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const WEDDING_PACKAGES = [
  {
    tier: "Bronze Package",
    cups: "300 Cups",
    description:
      "Hangat untuk akad nikah & intimate wedding, diracik langsung oleh tim barista kami di lokasi acara.",
  },
  {
    tier: "Silver Package",
    cups: "600 Cups",
    featured: true,
    description:
      "Pilihan paling pas untuk resepsi dengan lini lengkap Coffee & Non-Coffee Series Dua Carita.",
  },
  {
    tier: "Gold Package",
    cups: "1.150 Cups",
    description:
      "Kapasitas besar untuk resepsi meriah agar setiap tamu pulang membawa cerita manisnya sendiri.",
  },
];

export default function PortfolioCollaboration() {
  const waNumber = "6281280823100";
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    "Halo Dua Carita Coffee, saya ingin menanyakan info Wedding Package / kolaborasi booth untuk acara kami."
  )}`;

  return (
    <section
      id="kolaborasi"
      className="relative py-14 sm:py-24 lg:py-28 px-5 sm:px-8 border-t border-white/10"
      style={{
        background:
          "radial-gradient(ellipse 85% 75% at 75% 40%, #7C1311 0%, #4A0807 48%, #260404 100%)",
      }}
    >
      <div className="max-w-[1280px] mx-auto space-y-12">
        {/* Authentic IG Wedding Hook ("STOP THE WEDDING! / Tapii.....") */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center px-4 py-1 rounded-full border border-white/50 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
              Wedding Package • Early Bird Promo
            </span>

            <h2 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] tracking-[-0.02em] text-white">
              STOP THE WEDDING!
              <span className="block font-display font-normal text-xl sm:text-2xl text-[#EEDCD4] mt-2">
                Tapii..... jangan sampai kopinya ketinggalan.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-[#EBD8D0] max-w-xl leading-relaxed">
              Hadirkan{" "}
              <span className="font-serif italic text-lg text-white">Carita</span>{" "}
              hangat di hari bahagiamu—mulai dari Wedding Package, pop-up booth
              bazaar kampus, hingga pesanan botol untuk acara keluarga.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-display font-semibold text-xs sm:text-sm transition-colors shadow-[0_12px_30px_rgba(0,0,0,0.3)]"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WA: +62 812 8082 3100</span>
            </a>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-white/35 hover:border-white hover:bg-white/[0.08] text-white font-display font-medium text-xs sm:text-sm transition-colors"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>DM @duacaritacoffee</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>
        </div>

        {/* 3 Official Wedding Package Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {WEDDING_PACKAGES.map((pkg) => (
            <a
              key={pkg.tier}
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                `Halo Dua Carita Coffee, saya tertarik dengan Wedding Package ${pkg.tier} (${pkg.cups}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`group rounded-3xl p-7 border transition-all flex flex-col justify-between gap-6 ${
                pkg.featured
                  ? "bg-white text-[#2A0504] border-white shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                  : "bg-white/[0.06] hover:bg-white/[0.11] text-white border-white/20 hover:border-white/45"
              }`}
            >
              <div className="space-y-2.5">
                <span
                  className={`font-serif italic text-base block ${
                    pkg.featured ? "text-[#530C0A]" : "text-[#EBD8D0]"
                  }`}
                >
                  {pkg.tier}
                </span>
                <div className="font-display font-bold text-3xl sm:text-4xl tracking-tight tabular-nums">
                  {pkg.cups}
                </div>
                <p
                  className={`text-xs sm:text-sm leading-relaxed pt-1 ${
                    pkg.featured ? "text-[#5E4E49]" : "text-[#EBD8D0]"
                  }`}
                >
                  {pkg.description}
                </p>
              </div>

              <div
                className={`pt-4 border-t flex items-center justify-between text-xs font-semibold ${
                  pkg.featured
                    ? "border-black/10 text-[#4C0908]"
                    : "border-white/15 text-white"
                }`}
              >
                <span>Tanya Harga Early Bird</span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
