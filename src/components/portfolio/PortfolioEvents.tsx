import { MapPin, Calendar } from "lucide-react";

interface EventItem {
  name: string;
  location: string;
  badge: string;
  isUpcoming?: boolean;
  description: string;
}

const EVENTS_LIST: EventItem[] = [
  {
    name: "Bazar Pendidikan Broadcasting Vol.14",
    location: "Kampus IKOPIN, Bandung",
    badge: "Upcoming Event",
    isUpcoming: true,
    description:
      "Siap hadir kembali menyapa mahasiswa dan pengunjung festival penyiaran dengan racikan kopi susu aren segar andalan.",
  },
  {
    name: "Bazar PMI",
    location: "Jl. Aceh No. 79, Cihapit, Bandung Wetan",
    badge: "Sukses Digelar",
    description:
      "Menemani semangat para relawan dan masyarakat Kota Bandung dalam perhelatan aksi kemanusiaan PMI Jawa Barat.",
  },
  {
    name: "CONEXT",
    location: "Kampus UPI Cibiru, Bandung",
    badge: "Sukses Digelar",
    description:
      "Meramaikan panggung festival kreatif mahasiswa UPI Cibiru dengan antusiasme ratusan cup terjual.",
  },
  {
    name: "PRABASWARA",
    location: "Kampus IKOPIN, Bandung",
    badge: "Sukses Digelar",
    description:
      "Booth Dua Carita Coffee menjadi titik kumpul hangat peserta festival seni dan budaya di IKOPIN.",
  },
  {
    name: "ORKAFEST",
    location: "Kampus UPI Cibiru, Bandung",
    badge: "Sukses Digelar",
    description:
      "Pesta musik dan orkestrasi kampus yang disemarakkan oleh aroma kopi segar Dua Carita.",
  },
  {
    name: "MOKAZAR",
    location: "Bazaar MOKAZAR, Bandung",
    badge: "Sukses Digelar",
    description:
      "Pengalaman bazaar awal yang mengukir cerita persahabatan dan sambutan hangat para penikmat kopi pertama kami.",
  },
];

export default function PortfolioEvents() {
  const upcomingEvent = EVENTS_LIST.find((ev) => ev.isUpcoming);
  const pastEvents = EVENTS_LIST.filter((ev) => !ev.isUpcoming);

  return (
    <section
      id="event"
      className="bg-[#F9F6F2] text-[#1B1412] py-20 sm:py-28 px-4 sm:px-6 border-t border-black/[0.08]"
    >
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5C110F] block">
              Rekam Jejak Event
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#1B1412] tracking-tight leading-tight">
              Perjalanan Pop-Up Booth di Bandung.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6E625D] max-w-md leading-relaxed">
            Dari festival seni kampus hingga bazaar kemanusiaan di pusat kota, kami selalu bangga menjadi bagian dari keriaan acara Anda.
          </p>
        </div>

        {/* Featured Upcoming Event */}
        {upcomingEvent && (
          <div className="rounded-[24px] bg-[#340807] text-[#FBF7F2] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-[#FBF7F2]">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>{upcomingEvent.badge}</span>
              </div>
              <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
                {upcomingEvent.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#D4C1B6] leading-relaxed">
                {upcomingEvent.description}
              </p>
            </div>

            <div className="lg:text-right space-y-2 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/15">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FBF7F2]">
                <MapPin className="h-4 w-4 text-[#DFC8BC] shrink-0" />
                <span>{upcomingEvent.location}</span>
              </div>
              <div className="flex items-center lg:justify-end gap-2 text-xs text-[#C7B0A4]">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>Pop-Up Booth Dua Carita</span>
              </div>
            </div>
          </div>
        )}

        {/* Archive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {pastEvents.map((ev) => (
            <article
              key={ev.name}
              className="rounded-[20px] bg-white border border-black/[0.08] p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F7F5F2] text-[#5C110F] border border-black/[0.06]">
                    {ev.badge}
                  </span>
                  <span className="text-[11px] font-medium text-[#786D68]">
                    Bandung
                  </span>
                </div>

                <h3 className="font-display font-bold text-lg text-[#1B1412] leading-snug">
                  {ev.name}
                </h3>

                <p className="text-xs sm:text-sm text-[#6E625D] leading-relaxed">
                  {ev.description}
                </p>
              </div>

              <div className="pt-4 border-t border-black/[0.07] flex items-center gap-2 text-xs font-medium text-[#5C110F]">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ev.location}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
