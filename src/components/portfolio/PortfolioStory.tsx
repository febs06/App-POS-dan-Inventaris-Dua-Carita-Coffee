"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Search } from "lucide-react";

export default function PortfolioStory() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".story-reveal", {
        opacity: 0,
        y: 26,
        duration: 0.75,
        ease: "power2.out",
        stagger: 0.1,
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
      id="cerita"
      ref={sectionRef}
      className="relative py-14 sm:py-24 lg:py-28 px-5 sm:px-8 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 80% 70% at 20% 45%, #76110F 0%, #480807 48%, #260404 100%)",
      }}
    >
      {/* Oversized Translucent Watermark "01" (IG Chapter motif) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -left-8 top-10 font-display font-bold text-[16rem] sm:text-[24rem] leading-none text-white/[0.04]"
      >
        01
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto space-y-20">
        {/* Part 1: "What is Dua Carita?" — Dictionary Card Motif from IG */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 story-reveal">
            {/* Search bar + White Dictionary Card (direct tribute to IG foundation post) */}
            <div className="space-y-3 max-w-md">
              <div className="flex items-center gap-3 px-4 py-3 rounded-full bg-white/10 border border-white/25 text-xs sm:text-sm text-white/90">
                <Search className="h-4 w-4 text-white/70 shrink-0" />
                <span>What is Dua Carita?</span>
              </div>

              <div className="rounded-3xl bg-white text-[#2A0504] p-7 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.45)] space-y-4">
                <div className="flex items-baseline justify-between gap-2 border-b border-black/10 pb-3">
                  <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#4C0908]">
                    Dua{" "}
                    <span className="font-serif italic font-semibold">Carita</span>
                  </h2>
                  <span className="text-xs font-medium text-[#7A5E58]">noun</span>
                </div>
                <p className="font-mono text-xs text-[#6E5651]">
                  [/du•a ca•ri•ta/] • dari Bahasa Sunda: &ldquo;cerita&rdquo;
                </p>
                <p className="text-sm text-[#3F2A26] leading-relaxed">
                  Dua sisi yang bertemu di dalam satu gelas: racikan sepenuh hati
                  di balik bar, dan obrolan hangat di tanganmu.{" "}
                  <span className="font-serif italic text-base text-[#4C0908]">
                    Every brew has its own story.
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Part 2: CHAPTER 01 Frosted Narrative Box (direct tribute to Aug 15 IG post) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="story-reveal inline-flex items-center px-4 py-1 rounded-full border border-white/60 text-[11px] font-bold uppercase tracking-[0.22em] text-white">
              CHAPTER 01
            </div>

            <h2 className="story-reveal font-display font-bold text-3xl sm:text-5xl leading-[1.08] tracking-[-0.02em] text-white">
              Setiap{" "}
              <span className="inline-block font-normal">
                <span className="font-script text-[1.4em] leading-none -mr-1">C</span>
                <span className="font-serif italic text-[1.05em]">arita</span>
              </span>
              , punya awalnya.
            </h2>

            {/* Frosted Translucent Narrative Box (exact IG Chapter 01 device) */}
            <div className="story-reveal rounded-2xl bg-white/[0.07] backdrop-blur-sm border border-white/25 p-6 sm:p-7 space-y-3 text-sm sm:text-base text-[#F2E4DD] leading-relaxed">
              <p>
                Dulu, semuanya hanya dimulai dari sebuah ide, beberapa percobaan,
                dan keinginan untuk menghadirkan lebih dari sekadar secangkir kopi.
              </p>
              <p>
                Kami memulai langkah pertama lewat{" "}
                <strong className="text-white font-semibold">
                  01. Hazelnut Latte — Carita Pertama Kami
                </strong>
                , hingga kini perjalanan itu membawa botol-botol Dua Carita dari
                meja racik di Bandung sampai ke tangan yang jauh di Bogor.
              </p>
            </div>

            {/* Subtle Companion Strip: Hazelnut Latte & Bogor Milestone */}
            <div className="story-reveal grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="flex items-center gap-3.5 rounded-2xl bg-black/25 border border-white/15 p-3.5">
                <img
                  src="/products/hazelnut-latte.jpg"
                  alt="01. Hazelnut Latte"
                  className="h-14 w-14 rounded-xl object-cover shrink-0 border border-white/15"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60 block">
                    01. Carita Pertama Kami
                  </span>
                  <span className="font-display font-semibold text-sm text-white block truncate">
                    Hazelnut Latte
                  </span>
                  <span className="text-[11px] text-[#E6D4CC]">
                    Nutty • Creamy • Rich
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl bg-black/25 border border-white/15 p-3.5">
                <img
                  src="/products/matcha-latte.jpg"
                  alt="Satu Carita sampai ke Bogor"
                  className="h-14 w-14 rounded-xl object-cover shrink-0 border border-white/15"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60 block">
                    Bandung → Bogor
                  </span>
                  <span className="font-display font-semibold text-sm text-white block truncate">
                    Satu Carita sampai ke Bogor.
                  </span>
                  <span className="text-[11px] text-[#E6D4CC]">
                    Pengiriman botol fresh luar kota
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
