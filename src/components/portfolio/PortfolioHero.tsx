"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";

export default function PortfolioHero() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !heroRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-reveal", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.1,
      });

      gsap.from(".hero-polaroid", {
        y: 36,
        opacity: 0,
        rotate: 0,
        duration: 1.0,
        ease: "power3.out",
        stagger: 0.12,
        delay: 0.25,
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 75% 65% at 72% 48%, #841513 0%, #560B0A 44%, #2A0404 100%)",
      }}
    >
      {/* Subtle diagonal velvet light-fold sheen like the IG tiles */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          background:
            "linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 38%, rgba(0,0,0,0.28) 70%, rgba(255,255,255,0.04) 100%)",
        }}
      />

      {/* Oversized translucent watermark "2" in background */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-12 top-16 font-serif italic text-[22rem] sm:text-[32rem] leading-none text-white/[0.035]"
      >
        2
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 pt-22 sm:pt-28 pb-10 sm:pb-12 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
        {/* Left: Authentic Dua Carita Instagram Typography */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          <div className="hero-reveal inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/40 bg-white/[0.04] text-[11px] font-medium tracking-[0.14em] uppercase text-white/90">
            <span>Based In Bandung</span>
            <span className="text-white/40">•</span>
            <span>@duacaritacoffee</span>
          </div>

          {/* Exact IG Signature Headline: Bold Sans + Calligraphic Script "C" + Serif "arita" */}
          <h1 className="hero-reveal font-display font-bold tracking-[-0.025em] leading-[1.06] text-[2.55rem] sm:text-[4.4rem] lg:text-[5rem] text-white">
            Satu{" "}
            <span className="inline-block font-normal">
              <span className="font-script text-[1.42em] leading-none -mr-1 text-white">
                C
              </span>
              <span className="font-serif italic text-[1.06em] tracking-normal text-white">
                arita
              </span>
            </span>
            <br />
            banyak pilihan.
          </h1>

          <p className="hero-reveal text-sm sm:text-base text-[#EEDCD4] max-w-md leading-relaxed">
            Setiap orang punya selera. Kami punya{" "}
            <span className="font-serif italic text-lg text-white">Carita</span>{" "}
            untuk menemanimu — meracik rasa &amp; cerita dalam setiap tegukan.
          </p>

          {/* Iconic IG White Highlight Block Quote ("ah cuma dunia") */}
          <div className="hero-reveal pt-1 space-y-2 max-w-md">
            <div className="text-base sm:text-lg font-display font-bold text-white leading-[1.65]">
              <span>&ldquo;ah cuma dunia&rdquo; — </span>
              <span className="inline-block bg-white text-[#4C0908] px-2.5 py-0.5 font-semibold mt-1 sm:mt-0 leading-snug">
                dua Carita signature satu kak.
              </span>
            </div>
            <p className="text-xs text-white/75">
              yang penting, jangan sampe lupa ngopi.
            </p>
          </div>

          <div className="hero-reveal flex flex-wrap items-center gap-3 pt-3">
            <a
              href="#menu"
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-display font-semibold text-xs sm:text-sm transition-colors shadow-[0_12px_30px_rgba(0,0,0,0.3)]"
            >
              <span>Choose Your Carita</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#cerita"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/35 hover:border-white hover:bg-white/[0.08] text-white font-display font-medium text-xs sm:text-sm transition-colors"
            >
              <span>Baca Chapter 01</span>
            </a>
          </div>
        </div>

        {/* Right: IG Polaroid & Studio Cup Showcase */}
        <div className="lg:col-span-5 relative flex items-center justify-center">
          <div className="relative w-full max-w-[300px] sm:max-w-[390px] py-2 sm:py-4">
            {/* Main Crisp White Polaroid Frame (matching IG feed Polaroids) */}
            <div className="hero-polaroid relative bg-white p-3 pb-11 shadow-[0_28px_70px_rgba(0,0,0,0.55)] -rotate-2">
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#2A0404]">
                <img
                  src="/products/dua-carita-signature.jpg"
                  alt="Dua Carita Signature"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute bottom-3 inset-x-3.5 flex items-center justify-between text-[#3A0706]">
                <span className="font-serif italic text-sm font-semibold">
                  Dua Carita Signature
                </span>
                <span className="font-display text-xs font-bold tabular-nums">
                  Rp 10.000
                </span>
              </div>
            </div>

            {/* Tilted Companion Polaroid */}
            <div className="hero-polaroid hidden sm:block absolute -right-6 -bottom-4 w-44 bg-white p-2 pb-8 shadow-[0_22px_50px_rgba(0,0,0,0.5)] rotate-6 border border-black/5">
              <div className="aspect-square w-full overflow-hidden bg-[#2A0404]">
                <img
                  src="/products/aren-latte.jpg"
                  alt="Aren Latte"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute bottom-2 inset-x-2.5 flex items-center justify-between text-[#3A0706]">
                <span className="font-serif italic text-xs font-semibold">
                  Aren Latte
                </span>
                <span className="font-display text-[10px] font-bold tabular-nums">
                  13K
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Signature Bottom Repeating Ticker Strip (seen on IG bazaar poster) */}
      <div className="relative z-10 border-y border-white/20 bg-black/20 py-2.5 overflow-hidden">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex items-center justify-between gap-6 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-white/75 whitespace-nowrap overflow-x-auto no-scrollbar">
          <span>CHOOSE YOUR CARITA</span>
          <span className="text-white/35">•</span>
          <span>MERACIK RASA &amp; CARITA DALAM SETIAP TEGUKAN</span>
          <span className="text-white/35">•</span>
          <span>BASED IN BANDUNG</span>
          <span className="text-white/35">•</span>
          <span>@DUACARITACOFFEE</span>
        </div>
      </div>
    </section>
  );
}
