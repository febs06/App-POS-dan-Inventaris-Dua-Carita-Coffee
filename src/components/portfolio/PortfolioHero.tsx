"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowDownRight, ArrowRight } from "lucide-react";

export default function PortfolioHero() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !heroRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-line", {
        yPercent: 108,
        duration: 0.9,
        ease: "power4.out",
        stagger: 0.1,
      });

      gsap.from(".hero-fade", {
        opacity: 0,
        y: 22,
        duration: 0.75,
        ease: "power3.out",
        stagger: 0.08,
        delay: 0.3,
      });

      gsap.from(".hero-panel-card", {
        opacity: 0,
        x: 36,
        rotate: 2,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.12,
        delay: 0.2,
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] bg-[#340807] text-[#F9F6F2] flex flex-col justify-between overflow-hidden"
    >
      {/* Monument Signature Diagonal Split Surface (Desktop) */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 right-0 w-[49%] bg-[#D94B26] pointer-events-none"
        style={{ clipPath: "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)" }}
      />
      {/* Secondary dark diagonal accent stripe */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 right-[45%] w-[6px] bg-[#F9F6F2]/90 pointer-events-none origin-top"
        style={{ transform: "skewX(-7.5deg)" }}
      />

      {/* Main Content Container */}
      <div className="relative z-10 max-w-[1380px] w-full mx-auto px-4 sm:px-8 pt-24 pb-12 lg:pt-28 lg:pb-16 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
        {/* Left: Massive Condensed Poster Headline */}
        <div className="lg:col-span-7 space-y-6 lg:pr-8">
          <div className="hero-fade inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-[#F5C7B8]">
            <span className="h-[2px] w-8 bg-[#D94B26]" />
            <span>Meracik Rasa &amp; Carita • Based In Bandung</span>
          </div>

          <h1 className="font-condensed font-extrabold uppercase tracking-[-0.02em] leading-[0.88] text-[3.4rem] sm:text-[5.2rem] lg:text-[6.2rem] xl:text-[7rem] text-[#F9F6F2]">
            <span className="block overflow-hidden">
              <span className="hero-line block">Ada Cerita</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block">Di Setiap</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block text-[#F9F6F2]">
                Seduhan<span className="text-[#D94B26]">.</span>
              </span>
            </span>
          </h1>

          <p className="hero-fade text-sm sm:text-base text-[#E2CFC6] max-w-lg leading-relaxed font-normal">
            &ldquo;Choose your carita. Every Carita tells a different story.&rdquo;
            Meracik rasa dan cerita dalam setiap tegukan—dari pop-up booth bazaar
            kampus di Bandung, botol sharing hingga luar kota, sampai paket wedding.
          </p>

          <div className="hero-fade flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#menu"
              className="group inline-flex items-center gap-2.5 px-7 py-4 bg-[#F9F6F2] hover:bg-white text-[#140908] font-condensed font-extrabold uppercase tracking-[0.14em] text-sm transition-colors"
            >
              <span>Jelajahi 7 Menu</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#event"
              className="inline-flex items-center gap-2 px-6 py-4 border border-white/25 hover:border-[#F9F6F2] hover:bg-white/[0.06] text-[#F9F6F2] font-condensed font-bold uppercase tracking-[0.14em] text-sm transition-colors"
            >
              <span>Rekam Jejak Event</span>
              <ArrowDownRight className="h-4 w-4 text-[#D94B26]" />
            </a>
          </div>
        </div>

        {/* Right: Angled Editorial Product Showcase Panel */}
        <div className="lg:col-span-5 relative">
          {/* Mobile diagonal accent backdrop */}
          <div className="lg:hidden absolute -inset-x-4 inset-y-4 bg-[#D94B26] -skew-y-3 pointer-events-none" />

          <div className="relative grid grid-cols-12 gap-3 sm:gap-4 items-end">
            {/* Primary Signature Frame */}
            <div className="hero-panel-card col-span-7 bg-[#140908] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-white/15 -rotate-1">
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#220B0A]">
                <img
                  src="/products/dua-carita-signature.jpg"
                  alt="Dua Carita Signature"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="pt-2.5 px-1 flex items-baseline justify-between gap-2">
                <span className="font-condensed text-sm font-bold uppercase tracking-wider text-white truncate">
                  Dua Carita Signature
                </span>
                <span className="font-sans text-xs font-bold text-[#F5C7B8] tabular-nums shrink-0">
                  10K
                </span>
              </div>
            </div>

            {/* Stacked Secondary Frames */}
            <div className="col-span-5 space-y-3 sm:space-y-4">
              <div className="hero-panel-card bg-[#140908] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-white/15 rotate-2">
                <div className="aspect-square w-full overflow-hidden bg-[#220B0A]">
                  <img
                    src="/products/aren-latte.jpg"
                    alt="Aren Latte"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="pt-2 px-1 flex items-baseline justify-between">
                  <span className="font-condensed text-xs font-bold uppercase tracking-wider text-white">
                    Aren Latte
                  </span>
                  <span className="text-[11px] font-bold text-[#F5C7B8] tabular-nums">
                    13K
                  </span>
                </div>
              </div>

              <div className="hero-panel-card bg-[#140908] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-white/15 -rotate-2">
                <div className="aspect-square w-full overflow-hidden bg-[#220B0A]">
                  <img
                    src="/products/matcha-latte.jpg"
                    alt="Matcha Latte"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="pt-2 px-1 flex items-baseline justify-between">
                  <span className="font-condensed text-xs font-bold uppercase tracking-wider text-white">
                    Matcha Latte
                  </span>
                  <span className="text-[11px] font-bold text-[#F5C7B8] tabular-nums">
                    16K
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Broadcast Metadata Strip */}
      <div className="relative z-10 border-t border-white/15 bg-[#140908]/80 backdrop-blur-xs">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/75">
          <span>00 / Dua Carita Coffee</span>
          <span className="hidden sm:inline text-white/30">•</span>
          <span>Based In Bandung • Pengiriman Botol</span>
          <span className="hidden md:inline text-white/30">•</span>
          <span className="text-[#F5C7B8]">Wedding Package &amp; Bazaar</span>
        </div>
      </div>
    </section>
  );
}
