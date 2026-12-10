import { MessageSquare, ArrowUpRight, Sparkles } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const WEDDING_PACKAGES = [
  {
    tier: "Bronze Package",
    cups: "300 Cups",
    description:
      "Cocok untuk akad nikah & intimate wedding dengan racikan kopi susu pilihan langsung di lokasi.",
  },
  {
    tier: "Silver Package",
    cups: "600 Cups",
    featured: true,
    description:
      "Paket favorit resepsi dengan tim barista penuh dan pilihan varian Coffee & Non-Coffee Series.",
  },
  {
    tier: "Gold Package",
    cups: "1.150 Cups",
    description:
      "Kapasitas besar untuk resepsi meriah sepanjang acara agar seluruh tamu kebagian seduhan segar.",
  },
];

const COLLAB_FORMATS = [
  {
    code: "A",
    title: "Bazaar Kampus & Festival",
    description:
      "Pop-up booth lengkap dengan tim barista, siap melayani antrean mahasiswa dan pengunjung acara dengan cepat dan konsisten.",
  },
  {
    code: "B",
    title: "Gathering Kantor & Workshop",
    description:
      "Paket coffee break segar untuk meeting, seminar, atau perayaan pencapaian tim kerja Anda di area Bandung.",
  },
  {
    code: "C",
    title: "Botol Sharing & Luar Kota",
    description:
      "Pesanan botol 250 ML & 1 Liter untuk acara keluarga atau kirim luar kota (Bandung, Bogor, dan sekitarnya).",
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
      className="relative bg-[#340807] text-[#F9F6F2] py-24 sm:py-32 px-4 sm:px-8"
    >
      {/* Sharp Diagonal Top Edge */}
      <div
        aria-hidden="true"
        className="absolute -top-10 left-0 right-0 h-11 bg-[#340807] pointer-events-none"
        style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }}
      />

      <div className="max-w-[1380px] mx-auto space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-[#F5C7B8]">
              <span>04 / Wedding &amp; Kolaborasi</span>
              <span className="h-[2px] w-10 bg-[#D94B26]" />
            </div>
            <h2 className="font-condensed font-extrabold uppercase text-4xl sm:text-6xl lg:text-[4.5rem] leading-[0.88] tracking-[-0.02em] text-white">
              Wedding Package &amp; Pop-Up Booth<span className="text-[#D94B26]">.</span>
            </h2>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-[#D94B26] hover:bg-[#EB5A34] text-white font-condensed font-extrabold uppercase tracking-[0.14em] text-sm transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WA: +62 812 8082 3100</span>
            </a>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-4 border border-white/25 hover:border-white hover:bg-white/[0.06] text-white font-condensed font-bold uppercase tracking-[0.14em] text-sm transition-colors"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>@duacaritacoffee</span>
              <ArrowUpRight className="h-4 w-4 text-[#D94B26]" />
            </a>
          </div>
        </div>

        {/* Official Wedding Package Tiers (from IG) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#F5C7B8]">
              <Sparkles className="h-3.5 w-3.5 text-[#D94B26]" />
              <span>Wedding Package by Dua Carita Coffee • Early Bird Promo</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {WEDDING_PACKAGES.map((pkg) => (
              <a
                key={pkg.tier}
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                  `Halo Dua Carita Coffee, saya tertarik dengan Wedding Package ${pkg.tier} (${pkg.cups}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`group p-6 sm:p-7 border transition-colors flex flex-col justify-between gap-5 ${
                  pkg.featured
                    ? "bg-[#D94B26] border-[#D94B26] text-white"
                    : "bg-[#140908] border-white/15 hover:border-[#D94B26] text-[#F9F6F2]"
                }`}
              >
                <div className="space-y-2">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.2em] block ${
                      pkg.featured ? "text-white/85" : "text-[#F5C7B8]"
                    }`}
                  >
                    {pkg.tier}
                  </span>
                  <div className="font-condensed font-extrabold uppercase text-4xl sm:text-5xl leading-none tracking-tight">
                    {pkg.cups}
                  </div>
                  <p
                    className={`text-xs sm:text-sm leading-relaxed pt-2 ${
                      pkg.featured ? "text-white/90" : "text-[#D8C4BA]"
                    }`}
                  >
                    {pkg.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/20 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                  <span>Tanya Harga Early Bird</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* 3 Architectural Collaboration Formats */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-white/15">
          {COLLAB_FORMATS.map((item) => (
            <div
              key={item.code}
              className="py-8 md:px-6 first:md:pl-0 last:md:pr-0 border-b md:border-b-0 md:border-r last:border-r-0 border-white/15 space-y-3"
            >
              <span className="font-condensed text-xs font-extrabold uppercase tracking-[0.22em] text-[#D94B26] block">
                Format {item.code}
              </span>
              <h3 className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#D8C4BA] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
