import { MessageSquare, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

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
    title: "Wedding & Intimate Party",
    description:
      "Suguhan kopi susu aren otentik dan kemasan botol 250 ML / 1 L custom untuk souvenir maupun sajian tamu undangan.",
  },
];

export default function PortfolioCollaboration() {
  const waUrl =
    "https://wa.me/6282119718463?text=Halo%20Dua%20Carita%20Coffee%2C%20saya%20ingin%20mengajak%20kolaborasi%20booth%20%2F%20memesan%20coffee%20catering%20untuk%20acara%20kami...";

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
              <span>04 / Kolaborasi &amp; Catering</span>
              <span className="h-[2px] w-10 bg-[#D94B26]" />
            </div>
            <h2 className="font-condensed font-extrabold uppercase text-4xl sm:text-6xl lg:text-[4.5rem] leading-[0.88] tracking-[-0.02em] text-white">
              Ajak Dua Carita Ke Acara Anda<span className="text-[#D94B26]">.</span>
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
              <span>Hubungi WhatsApp</span>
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

        {/* 3 Architectural Format Blocks */}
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
