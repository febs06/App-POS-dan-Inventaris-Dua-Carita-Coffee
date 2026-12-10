"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
    name: "MOKA-KU UPI Cibiru 2026",
    location: "Kampus UPI Cibiru, Bandung",
    badge: "Bazaar Perdana • 150+ Cup",
    isUpcoming: true,
    description:
      "20 Agustus 2026 — Hari pertama Dua Carita Coffee membuka booth bazaar di MOKA-KU UPI Cibiru dengan pencapaian lebih dari 150 cup/Carita terjual dari pesanan pertama hingga tegukan terakhir.",
  },
  {
    name: "ACC FEST 2026",
    location: "Kampus IKOPIN, Bandung",
    badge: "Desember 2026",
    description:
      "Hadir menyapa pengunjung dan mahasiswa IKOPIN dengan lini kopi susu signature dan racikan dingin segar Dua Carita.",
  },
  {
    name: "Bazar Expo POLMAN",
    location: "Politeknik Manufaktur Bandung",
    badge: "November 2026",
    description:
      "Kolaborasi booth bersama tim Kewirausahaan (KWU) POLMAN melayani pengunjung expo kampus.",
  },
  {
    name: "Bazar PMI",
    location: "Jl. Aceh No. 79, Cihapit, Bandung",
    badge: "September 2026",
    description:
      "Menemani semangat para relawan dan masyarakat Kota Bandung dalam perhelatan aksi kemanusiaan PMI Jawa Barat.",
  },
  {
    name: "CONEXT",
    location: "Kampus UPI Cibiru, Bandung",
    badge: "September 2026",
    description:
      "Meramaikan panggung festival kreatif mahasiswa UPI Cibiru dengan antusiasme pengunjung booth.",
  },
  {
    name: "PRABASWARA",
    location: "Kampus IKOPIN, Bandung",
    badge: "September 2026",
    description:
      "Booth Dua Carita Coffee menjadi titik kumpul hangat peserta festival seni dan budaya di IKOPIN.",
  },
  {
    name: "ORKAFEST",
    location: "Kampus UPI Cibiru, Bandung",
    badge: "Agustus 2026",
    description:
      "Pesta musik dan orkestrasi kampus yang disemarakkan oleh aroma kopi segar Dua Carita.",
  },
];

export default function PortfolioEvents() {
  const upcomingEvent = EVENTS_LIST.find((ev) => ev.isUpcoming);
  const pastEvents = EVENTS_LIST.filter((ev) => !ev.isUpcoming);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".event-card", {
        opacity: 0,
        y: 28,
        duration: 0.65,
        ease: "power3.out",
        stagger: 0.08,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 72%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="event"
      ref={sectionRef}
      className="relative bg-[#F9F6F2] text-[#140908] py-24 sm:py-32 px-4 sm:px-8"
    >
      {/* Sharp Diagonal Top Edge */}
      <div
        aria-hidden="true"
        className="absolute -top-10 left-0 right-0 h-11 bg-[#F9F6F2] pointer-events-none"
        style={{ clipPath: "polygon(0 100%, 100% 0, 100% 100%)" }}
      />

      <div className="max-w-[1380px] mx-auto space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-[#D94B26]">
              <span>03 / Rekam Jejak Event</span>
              <span className="h-[1px] w-10 bg-[#D94B26]/50" />
            </div>
            <h2 className="font-condensed font-extrabold uppercase text-4xl sm:text-6xl leading-[0.9] tracking-[-0.015em] text-[#140908]">
              Pop-Up Booth Di Bandung<span className="text-[#D94B26]">.</span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5C4E49] max-w-md leading-relaxed">
            Dari festival seni kampus hingga bazaar kemanusiaan di pusat kota, kami hadir membawa racikan segar langsung ke tengah acara Anda.
          </p>
        </div>

        {/* Monument Diagonal Split Featured Upcoming Event */}
        {upcomingEvent && (
          <div className="event-card relative overflow-hidden bg-[#340807] text-[#F9F6F2] grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-7 sm:p-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D94B26] text-white font-condensed text-xs font-extrabold uppercase tracking-[0.18em]">
                <span>{upcomingEvent.badge}</span>
              </div>
              <h3 className="font-condensed font-extrabold uppercase text-3xl sm:text-5xl leading-[0.95] tracking-tight">
                {upcomingEvent.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#DECBC2] leading-relaxed max-w-2xl">
                {upcomingEvent.description}
              </p>
            </div>

            <div className="lg:col-span-4 bg-[#D94B26] text-white p-7 sm:p-10 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/80 block">
                  Lokasi Booth
                </span>
                <div className="flex items-start gap-2 font-display font-bold text-base sm:text-lg leading-snug">
                  <MapPin className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>{upcomingEvent.location}</span>
                </div>
              </div>
              <div className="pt-4 border-t border-white/25 flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
                <Calendar className="h-4 w-4 shrink-0" />
                <span>Pop-Up Booth Dua Carita</span>
              </div>
            </div>
          </div>
        )}

        {/* Archive Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pastEvents.map((ev, index) => (
            <article
              key={ev.name}
              className="event-card bg-white border border-black/10 p-6 flex flex-col justify-between gap-6 hover:border-[#340807] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.08]">
                  <span className="font-condensed text-sm font-extrabold text-[#D94B26] tracking-wider">
                    0{index + 1}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#5C4E49]">
                    {ev.badge}
                  </span>
                </div>

                <h3 className="font-condensed font-extrabold uppercase text-2xl text-[#140908] tracking-wide">
                  {ev.name}
                </h3>

                <p className="text-xs sm:text-sm text-[#5C4E49] leading-relaxed">
                  {ev.description}
                </p>
              </div>

              <div className="pt-3 border-t border-black/[0.08] flex items-center gap-2 text-xs font-semibold text-[#340807]">
                <MapPin className="h-3.5 w-3.5 text-[#D94B26] shrink-0" />
                <span className="truncate">{ev.location}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
