import { MessageSquare, Users, Building2, HeartHandshake, ArrowUpRight } from "lucide-react";
import InstagramIcon from "./InstagramIcon";

const COLLAB_FORMATS = [
  {
    icon: Users,
    title: "Bazaar Kampus & Festival",
    description:
      "Pop-up booth lengkap dengan tim barista, siap melayani antrean mahasiswa dan pengunjung acara dengan cepat dan konsisten.",
  },
  {
    icon: Building2,
    title: "Gathering Kantor & Workshop",
    description:
      "Paket coffee break segar untuk meeting, seminar, atau perayaan pencapaian tim kerja Anda di area Bandung.",
  },
  {
    icon: HeartHandshake,
    title: "Wedding & Intimate Party",
    description:
      "Suguhan kopi susu aren otentik dan kemasan botol custom untuk souvenir maupun sajian hangat tamu undangan.",
  },
];

export default function PortfolioCollaboration() {
  const waUrl =
    "https://wa.me/6282119718463?text=Halo%20Dua%20Carita%20Coffee%2C%20saya%20ingin%20mengajak%20kolaborasi%20booth%20%2F%20memesan%20coffee%20catering%20untuk%20acara%20kami...";

  return (
    <section
      id="kolaborasi"
      className="bg-white text-[#1B1412] py-20 sm:py-28 px-4 sm:px-6 border-t border-black/[0.08]"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5C110F] block">
              Ajak Kami ke Acara Anda
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#1B1412] tracking-tight leading-tight">
              Kolaborasi Pop-Up Booth &amp; Coffee Catering.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6E625D] max-w-md leading-relaxed">
            Hadirkan aroma seduhan kopi segar dan kehangatan Dua Carita Coffee untuk menyemarakkan acara spesial Anda.
          </p>
        </div>

        {/* Format List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COLLAB_FORMATS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[20px] bg-[#F9F6F2] border border-black/[0.07] p-6 space-y-3"
              >
                <div className="h-10 w-10 rounded-xl bg-white border border-black/[0.07] text-[#5C110F] flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-bold text-base text-[#1B1412]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#6E625D] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Deep Burgundy Contact Banner */}
        <div className="rounded-[28px] bg-[#340807] text-[#FBF7F2] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2.5 max-w-xl">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DFC8BC] block">
              Mulai Obrolan
            </span>
            <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
              Siap Berkolaborasi untuk Acara Berikutnya?
            </h3>
            <p className="text-xs sm:text-sm text-[#D4C1B6] leading-relaxed">
              Sampaikan tanggal, lokasi, dan konsep acara Anda. Tim Dua Carita Coffee akan menyiapkan penawaran paket seduhan terbaik.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 shrink-0">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F9F6F2] hover:bg-white text-[#340807] font-display font-semibold text-xs sm:text-sm transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Hubungi via WhatsApp</span>
            </a>
            <a
              href="https://www.instagram.com/duacaritacoffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-white/25 hover:border-white/50 hover:bg-white/[0.06] text-[#FBF7F2] font-semibold text-xs sm:text-sm transition-colors"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>DM @duacaritacoffee</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#DFC8BC]" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
