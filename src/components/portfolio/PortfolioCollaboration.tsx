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
      className="relative text-[#FBF7F4] py-24 sm:py-32 px-5 sm:px-10"
      style={{
        background:
          "radial-gradient(ellipse 85% 80% at 20% 25%, #6B110E 0%, #440907 48%, #260404 100%)",
      }}
    >
      {/* Diagonal Top Cut */}
      <div
        aria-hidden="true"
        className="absolute -top-9 left-0 right-0 h-10 bg-[#3B0807] pointer-events-none"
        style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }}
      />

      <div className="max-w-[1340px] mx-auto space-y-12">
        {/* Authentic IG Wedding Hook */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <span className="font-serif italic text-lg text-[#EBDAD3] block">
              Wedding Package by Dua Carita Coffee • Early Bird
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-5xl lg:text-[3.4rem] leading-[1.06] tracking-[-0.02em] text-white">
              STOP THE WEDDING!{" "}
              <span className="font-serif italic font-normal text-[#F3DDD3] block sm:inline">
                Tapii...
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#E6D4CC] max-w-xl leading-relaxed">
              Jangan sampai hari bahagiamu lewat tanpa sajian kopi yang hangat di
              tangan para tamu. Kami juga siap hadir untuk bazaar kampus, gathering
              kantor, hingga pesanan botol luar kota.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#F7F3EF] text-[#3A0706] font-display font-semibold text-xs sm:text-sm transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WA: +62 812 8082 3100</span>
            </a>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-white/25 hover:border-white hover:bg-white/[0.08] text-white font-display font-medium text-xs sm:text-sm transition-colors"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>DM @duacaritacoffee</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>
        </div>

        {/* 3 Official Wedding Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {WEDDING_PACKAGES.map((pkg) => (
            <a
              key={pkg.tier}
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                `Halo Dua Carita Coffee, saya tertarik dengan Wedding Package ${pkg.tier} (${pkg.cups}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`group rounded-[24px] p-7 border transition-colors flex flex-col justify-between gap-6 ${
                pkg.featured
                  ? "bg-white text-[#2A0504] border-white shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
                  : "bg-black/20 hover:bg-black/30 text-[#FBF7F4] border-white/15 hover:border-white/35"
              }`}
            >
              <div className="space-y-2.5">
                <span
                  className={`font-serif italic text-base block ${
                    pkg.featured ? "text-[#530C0A]" : "text-[#EBDAD3]"
                  }`}
                >
                  {pkg.tier}
                </span>
                <div className="font-display font-bold text-3xl sm:text-4xl tracking-tight tabular-nums">
                  {pkg.cups}
                </div>
                <p
                  className={`text-xs sm:text-sm leading-relaxed pt-1 ${
                    pkg.featured ? "text-[#5E4E49]" : "text-[#E6D4CC]"
                  }`}
                >
                  {pkg.description}
                </p>
              </div>

              <div
                className={`pt-4 border-t flex items-center justify-between text-xs font-semibold ${
                  pkg.featured
                    ? "border-black/10 text-[#530C0A]"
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
