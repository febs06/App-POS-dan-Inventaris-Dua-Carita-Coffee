"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight, ArrowDown } from "lucide-react";

export default function PortfolioHero() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !heroRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-line", {
        yPercent: 105,
        opacity: 0,
        duration: 0.95,
        ease: "power3.out",
        stagger: 0.12,
      });

      gsap.from(".hero-fade", {
        opacity: 0,
        y: 18,
        duration: 0.8,
        ease: "power2.out",
        stagger: 0.1,
        delay: 0.35,
      });

      gsap.from(".hero-cup", {
        opacity: 0,
        y: 28,
        scale: 0.96,
        duration: 1.0,
        ease: "power3.out",
        delay: 0.2,
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden text-[#FBF7F4]"
      style={{
        background:
          "radial-gradient(ellipse 85% 75% at 72% 45%, #751310 0%, #4C0B09 42%, #290504 100%)",
      }}
    >
      {/* Subtle diagonal velvet sheen (matching Dua Carita IG studio backdrop) */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 right-0 w-[46%] bg-gradient-to-br from-white/[0.05] via-transparent to-black/25 pointer-events-none"
        style={{ clipPath: "polygon(16% 0%, 100% 0%, 100% 100%, 0% 100%)" }}
      />

      <div className="relative z-10 max-w-[1340px] w-full mx-auto px-5 sm:px-10 pt-24 pb-12 lg:pt-28 lg:pb-14 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left: Authentic Dua Carita Poetic Storytelling */}
        <div className="lg:col-span-7 space-y-6 lg:pr-6">
          <p className="hero-fade text-xs sm:text-sm font-medium tracking-wide text-[#EBDAD3]">
            Meracik Rasa &amp; Carita Dalam Setiap Tegukan — Bandung
          </p>

          <h1 className="font-display font-bold tracking-[-0.025em] leading-[1.04] text-[2.75rem] sm:text-[4.25rem] lg:text-[4.8rem] text-white">
            <span className="block overflow-hidden">
              <span className="hero-line block">
                Satu{" "}
                <span className="font-serif italic font-normal text-[1.16em] tracking-normal text-[#F7E8E1]">
                  Carita
                </span>
              </span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block">banyak pilihan.</span>
            </span>
          </h1>

          <p className="hero-fade text-sm sm:text-base text-[#E6D4CC] max-w-lg leading-relaxed font-normal">
            Setiap orang punya selera. Kami punya{" "}
            <span className="font-serif italic text-lg text-white">Carita</span>{" "}
            untuk menemanimu—dari obrolan singkat di sudut kampus Bandung sampai
            momen paling hangat di hari bahagiamu.
          </p>

          {/* Authentic IG Whisper Quote */}
          <div className="hero-fade border-l border-white/30 pl-4 py-1 max-w-md">
            <p className="font-serif italic text-lg sm:text-xl text-white/95 leading-snug">
              &ldquo;ah cuma dunia — Dua Carita Signature satu, kak.&rdquo;
            </p>
            <p className="text-xs text-[#DFC7BD] mt-1">
              yang penting, jangan sampe lupa ngopi.
            </p>
          </div>

          <div className="hero-fade flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#menu"
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white hover:bg-[#F7F3EF] text-[#3A0706] font-display font-semibold text-xs sm:text-sm transition-colors"
            >
              <span>Pilih Caritamu</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#kolaborasi"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/30 hover:border-white hover:bg-white/[0.08] text-white font-display font-medium text-xs sm:text-sm transition-colors"
            >
              <span>Wedding Package</span>
            </a>
          </div>
        </div>

        {/* Right: Velvet Framed Signature Product Composition */}
        <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
          <div className="hero-cup relative w-full max-w-[400px]">
            {/* Main Spotlight Frame */}
            <div className="relative rounded-[28px] overflow-hidden border border-white/15 bg-[#240404] shadow-[0_32px_80px_rgba(0,0,0,0.5)]">
              <div className="aspect-[4/5] w-full overflow-hidden">
                <img
                  src="/products/dua-carita-signature.jpg"
                  alt="Dua Carita Signature"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 bg-gradient-to-t from-[#1E0303] via-[#260404]/95 to-transparent flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-serif italic text-[#EBDAD3] block">
                    Our Signature Carita
                  </span>
                  <h2 className="font-display font-bold text-lg text-white leading-tight">
                    Dua Carita Signature
                  </h2>
                </div>
                <span className="font-display font-bold text-base text-white tabular-nums shrink-0">
                  Rp 10.000
                </span>
              </div>
            </div>

            {/* Quiet Floating Companion Cup (Bottom Left) */}
            <div className="hidden sm:flex items-center gap-3 absolute -left-8 bottom-8 bg-white text-[#2A0504] p-2.5 pr-4 rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.35)] border border-black/5">
              <img
                src="/products/aren-latte.jpg"
                alt="Aren Latte"
                className="h-12 w-12 rounded-xl object-cover shrink-0"
              />
              <div>
                <span className="text-[10px] font-serif italic text-[#6E5B55] block leading-none">
                  Sweet • Creamy • Indonesian
                </span>
                <span className="font-display font-bold text-xs text-[#2A0504] block mt-1">
                  Aren Latte — Rp 13.000
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Whisper Strip */}
      <div className="relative z-10 border-t border-white/10">
        <div className="max-w-[1340px] mx-auto px-5 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E2CDC4]">
          <span className="font-serif italic text-sm text-white/90">
            &ldquo;Choose your carita. Every Carita tells a different story.&rdquo;
          </span>
          <a
            href="#cerita"
            className="inline-flex items-center gap-1.5 text-white/75 hover:text-white transition-colors"
          >
            <span>Di balik setiap Carita</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
