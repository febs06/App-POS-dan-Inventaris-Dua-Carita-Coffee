"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin, Calendar } from "lucide-react";

interface EventItem {
  name: string;
  location: string;
  dateLabel: string;
  isFeatured?: boolean;
  description: string;
}

const EVENTS_LIST: EventItem[] = [
  {
    name: "MOKA-KU UPI Cibiru 2026",
    location: "Kampus UPI Cibiru, Bandung",
    dateLabel: "20 Agustus 2026 • 150+ Carita Terjual",
    isFeatured: true,
    description:
      "Satu hari, banyak Carita. Di hari pertama kami membuka booth bazaar, lebih dari 150 gelas tersaji dari pesanan pertama hingga tegukan terakhir.",
  },
  {
    name: "ACC FEST 2026",
    location: "Kampus IKOPIN, Bandung",
    dateLabel: "Desember 2026",
    description:
      "Menyapa pengunjung dan mahasiswa IKOPIN dengan lini kopi susu signature dan racikan dingin segar Dua Carita.",
  },
  {
    name: "Bazar Expo POLMAN",
    location: "Politeknik Manufaktur Bandung",
    dateLabel: "November 2026",
    description:
      "Kolaborasi booth bersama tim Kewirausahaan (KWU) POLMAN melayani pengunjung pameran kampus.",
  },
  {
    name: "Bazar PMI",
    location: "Jl. Aceh No. 79, Cihapit, Bandung",
    dateLabel: "September 2026",
    description:
      "Menemani semangat para relawan dan masyarakat Kota Bandung dalam perhelatan aksi kemanusiaan PMI Jawa Barat.",
  },
  {
    name: "CONEXT",
    location: "Kampus UPI Cibiru, Bandung",
    dateLabel: "September 2026",
    description:
      "Meramaikan panggung festival kreatif mahasiswa UPI Cibiru dengan antusiasme pengunjung booth.",
  },
  {
    name: "PRABASWARA",
    location: "Kampus IKOPIN, Bandung",
    dateLabel: "September 2026",
    description:
      "Booth Dua Carita Coffee menjadi titik kumpul hangat peserta festival seni dan budaya di IKOPIN.",
  },
  {
    name: "ORKAFEST",
    location: "Kampus UPI Cibiru, Bandung",
    dateLabel: "Agustus 2026",
    description:
      "Pesta musik dan orkestrasi kampus yang disemarakkan oleh aroma kopi segar Dua Carita.",
  },
];

export default function PortfolioEvents() {
  const featured = EVENTS_LIST.find((ev) => ev.isFeatured);
  const pastEvents = EVENTS_LIST.filter((ev) => !ev.isFeatured);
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
        y: 22,
        duration: 0.65,
        ease: "power2.out",
        stagger: 0.07,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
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
      className="relative bg-[#F7F3EF] text-[#240605] py-24 sm:py-32 px-5 sm:px-10"
    >
      {/* Diagonal Top Cut */}
      <div
        aria-hidden="true"
        className="absolute -top-9 left-0 right-0 h-10 bg-[#F7F3EF] pointer-events-none"
        style={{ clipPath: "polygon(0 100%, 100% 0, 100% 100%)" }}
      />

      <div className="max-w-[1340px] mx-auto space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="font-serif italic text-lg text-[#530C0A] block">
              Satu hari, banyak Carita
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-5xl tracking-[-0.02em] leading-[1.08] text-[#240605]">
              Jejak Pop-Up Booth di Bandung
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5E4E49] max-w-md leading-relaxed">
            Terima kasih untuk setiap{" "}
            <span className="font-serif italic text-base text-[#530C0A]">Carita</span>{" "}
            yang lahir di setiap meja bazaar yang pernah kami singgahi.
          </p>
        </div>

        {/* Featured Milestone Card (Velvet Burgundy) */}
        {featured && (
          <div
            className="event-card rounded-[28px] overflow-hidden text-[#FBF7F4] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8"
            style={{
              background:
                "radial-gradient(ellipse 90% 80% at 85% 20%, #6F120F 0%, #3E0807 60%, #260404 100%)",
            }}
          >
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/12 border border-white/20 text-xs font-medium text-white">
                {featured.dateLabel}
              </span>
              <h3 className="font-display font-bold text-2xl sm:text-4xl tracking-tight text-white">
                {featured.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#E6D4CC] leading-relaxed">
                {featured.description}
              </p>
            </div>

            <div className="lg:text-right space-y-1.5 shrink-0 pt-5 lg:pt-0 border-t lg:border-t-0 border-white/15">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <MapPin className="h-4 w-4 text-[#E6D4CC] shrink-0" />
                <span>{featured.location}</span>
              </div>
              <div className="flex items-center lg:justify-end gap-2 text-xs text-[#D8C0B6]">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>Bazaar Perdana Dua Carita Coffee</span>
              </div>
            </div>
          </div>
        )}

        {/* Archive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pastEvents.map((ev) => (
            <article
              key={ev.name}
              className="event-card rounded-[22px] bg-white border border-black/[0.07] p-6 flex flex-col justify-between gap-5 hover:border-[#530C0A]/40 transition-colors"
            >
              <div className="space-y-2.5">
                <span className="font-serif italic text-sm text-[#530C0A] block">
                  {ev.dateLabel}
                </span>
                <h3 className="font-display font-bold text-lg text-[#240605]">
                  {ev.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#5E4E49] leading-relaxed">
                  {ev.description}
                </p>
              </div>

              <div className="pt-3.5 border-t border-black/[0.06] flex items-center gap-2 text-xs font-medium text-[#530C0A]">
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
