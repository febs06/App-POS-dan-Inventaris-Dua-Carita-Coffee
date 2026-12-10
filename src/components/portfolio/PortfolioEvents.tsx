"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin } from "lucide-react";

interface EventItem {
  name: string;
  location: string;
  dateLabel: string;
  description: string;
}

const PAST_EVENTS: EventItem[] = [
  {
    name: "ACC FEST 2026",
    location: "Kampus IKOPIN, Bandung",
    dateLabel: "DESEMBER 2026",
    description:
      "Menyapa pengunjung dan mahasiswa IKOPIN dengan lini kopi susu signature dan racikan dingin segar Dua Carita.",
  },
  {
    name: "Bazar Expo POLMAN",
    location: "Politeknik Manufaktur Bandung",
    dateLabel: "NOVEMBER 2026",
    description:
      "Kolaborasi booth bersama tim Kewirausahaan (KWU) POLMAN melayani pengunjung pameran kampus.",
  },
  {
    name: "Bazar PMI",
    location: "Jl. Aceh No. 79, Cihapit, Bandung",
    dateLabel: "SEPTEMBER 2026",
    description:
      "Menemani semangat para relawan dan masyarakat Kota Bandung dalam perhelatan aksi kemanusiaan PMI Jawa Barat.",
  },
  {
    name: "CONEXT",
    location: "Kampus UPI Cibiru, Bandung",
    dateLabel: "SEPTEMBER 2026",
    description:
      "Meramaikan panggung festival kreatif mahasiswa UPI Cibiru dengan antusiasme pengunjung booth.",
  },
  {
    name: "PRABASWARA",
    location: "Kampus IKOPIN, Bandung",
    dateLabel: "SEPTEMBER 2026",
    description:
      "Booth Dua Carita Coffee menjadi titik kumpul hangat peserta festival seni dan budaya di IKOPIN.",
  },
  {
    name: "ORKAFEST",
    location: "Kampus UPI Cibiru, Bandung",
    dateLabel: "AGUSTUS 2026",
    description:
      "Pesta musik dan orkestrasi kampus yang disemarakkan oleh aroma kopi segar Dua Carita.",
  },
];

export default function PortfolioEvents() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".event-reveal", {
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
      className="relative py-14 sm:py-24 lg:py-28 px-5 sm:px-8 border-t border-white/10 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 80% 70% at 25% 30%, #75110F 0%, #480807 48%, #260404 100%)",
      }}
    >
      {/* Oversized Translucent Date Watermark ("20.8.26" from IG launch post) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-10 top-8 font-display font-extrabold text-[9rem] sm:text-[15rem] leading-none text-white/[0.04]"
      >
        20.8.26
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto space-y-14">
        {/* IG Highlight Motif: [Terima kasih] untuk setiap Carita hari ini */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="event-reveal inline-flex items-center px-4 py-1 rounded-full border border-white/50 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
              MOKA-KU 2026 • UPI CIBIRU • 20.08.26
            </span>

            <h2 className="event-reveal font-display font-bold text-3xl sm:text-5xl leading-[1.28] sm:leading-[1.15] tracking-tight text-white">
              <span className="inline-block bg-white text-[#4C0908] px-3 py-0.5 mr-2 mb-1 sm:mb-0 leading-snug">
                Terima kasih
              </span>
              untuk setiap{" "}
              <span className="inline-block font-normal">
                <span className="font-script text-[1.4em] leading-none -mr-1">C</span>
                <span className="font-serif italic text-[1.06em]">arita</span>
              </span>{" "}
              hari ini.
            </h2>

            <p className="event-reveal text-sm sm:text-base text-[#EEDCD4] max-w-xl leading-relaxed">
              Satu hari, banyak{" "}
              <span className="font-serif italic text-lg text-white">Carita</span>.
              Di hari pertama kami membuka booth bazaar di{" "}
              <strong className="text-white">MOKA-KU UPI Cibiru 2026</strong>,
              lebih dari <strong className="text-white">150+ gelas</strong> tersaji
              dari pesanan pertama hingga tegukan terakhir.
            </p>

            {/* Minimalist Outline Date/Location Box (direct tribute to IG bazaar poster) */}
            <div className="event-reveal inline-grid grid-cols-2 border border-white/45 divide-x divide-white/45 text-xs">
              <div className="px-4 py-3">
                <span className="block font-display font-extrabold text-xl sm:text-2xl text-white leading-none tabular-nums">
                  150+
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-white/75 mt-1 block">
                  Carita Terjual
                </span>
              </div>
              <div className="px-4 py-3 flex flex-col justify-center">
                <span className="text-[10px] uppercase tracking-[0.16em] text-white/65">
                  Bazaar Perdana
                </span>
                <span className="font-semibold text-white mt-0.5">
                  Kampus UPI Cibiru
                </span>
              </div>
            </div>
          </div>

          {/* Right: Tilted Polaroid Collage (matching Aug 20 IG post) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="event-reveal relative w-full max-w-[360px] py-4">
              <div className="bg-white p-2.5 pb-10 shadow-[0_24px_60px_rgba(0,0,0,0.5)] -rotate-2">
                <div className="aspect-[4/3] overflow-hidden bg-[#260404]">
                  <img
                    src="/products/caffe-latte.jpg"
                    alt="MOKA-KU UPI Cibiru 2026"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[#4C0908] text-[11px] font-semibold">
                  <span>MOKA-KU 2026</span>
                  <span className="font-mono">20.08.26</span>
                </div>
              </div>

              <div className="hidden sm:block absolute -right-5 -bottom-3 w-40 bg-white p-2 pb-7 shadow-[0_18px_45px_rgba(0,0,0,0.45)] rotate-6">
                <div className="aspect-square overflow-hidden bg-[#260404]">
                  <img
                    src="/products/choco-blend.jpg"
                    alt="Bazaar Dua Carita"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="absolute bottom-1.5 left-2.5 text-[10px] font-serif italic font-semibold text-[#4C0908]">
                  satu hari, banyak Carita.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Frosted Translucent Event Archive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
          {PAST_EVENTS.map((ev) => (
            <article
              key={ev.name}
              className="event-reveal rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] backdrop-blur-xs border border-white/15 p-6 flex flex-col justify-between gap-5 transition-colors"
            >
              <div className="space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/65 block">
                  {ev.dateLabel}
                </span>
                <h3 className="font-display font-bold text-lg text-white">
                  {ev.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#EBD8D0] leading-relaxed">
                  {ev.description}
                </p>
              </div>

              <div className="pt-3.5 border-t border-white/15 flex items-center gap-2 text-xs text-white/85">
                <MapPin className="h-3.5 w-3.5 text-white/65 shrink-0" />
                <span className="truncate">{ev.location}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
