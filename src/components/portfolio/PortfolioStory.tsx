"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const PILLARS = [
  {
    code: "01",
    title: "Ekstraksi Robusta Pilihan",
    text: "Biji kopi pilihan diracik dengan takaran presisi agar aroma tetap tegas namun nyaman dinikmati dingin.",
  },
  {
    code: "02",
    title: "100% Gula Aren & Pure Cocoa",
    text: "Menggunakan gula aren murni, ceremonial matcha, serta Dutch cocoa Van Houten untuk karakter rasa otentik.",
  },
  {
    code: "03",
    title: "Lahir di Panggung Bazaar",
    text: "Dirancang untuk layanan cepat di booth kampus, pameran kreatif, dan pesanan botol sharing di Bandung.",
  },
];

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
        y: 36,
        duration: 0.75,
        ease: "power3.out",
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
      className="relative bg-[#F9F6F2] text-[#140908] py-24 sm:py-32 px-4 sm:px-8"
    >
      {/* Sharp Diagonal Top Edge */}
      <div
        aria-hidden="true"
        className="absolute -top-10 left-0 right-0 h-11 bg-[#F9F6F2] pointer-events-none"
        style={{ clipPath: "polygon(0 100%, 100% 0, 100% 100%)" }}
      />

      <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="story-reveal flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-[#D94B26]">
            <span>01 / Kisah Kami</span>
            <span className="h-[1px] flex-1 max-w-[80px] bg-[#D94B26]/50" />
          </div>

          <h2 className="story-reveal font-condensed font-extrabold uppercase text-4xl sm:text-6xl lg:text-[4.2rem] leading-[0.92] tracking-[-0.015em] text-[#140908]">
            Berawal dari Obrolan, Tumbuh di Setiap Sudut Bandung.
          </h2>

          <p className="story-reveal text-sm sm:text-base text-[#5C4E49] leading-relaxed max-w-xl">
            Nama <strong className="text-[#340807]">Dua Carita</strong> berangkat dari
            keyakinan sederhana: setiap gelas kopi selalu menyimpan dua sisi—racikan
            sepenuh hati di balik bar, dan obrolan hangat di tangan penikmatnya.
          </p>

          <blockquote className="story-reveal border-l-4 border-[#D94B26] pl-5 py-1">
            <p className="font-display text-base sm:text-lg font-semibold text-[#340807] leading-snug">
              &ldquo;Every Carita tells a different story. Which one will you sip today?&rdquo;
            </p>
          </blockquote>
        </div>

        {/* Right Angled Visual + Numbered Editorial Specs */}
        <div className="lg:col-span-6 space-y-8">
          <div className="story-reveal grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-[#340807] p-2 overflow-hidden">
              <img
                src="/products/caffe-latte.jpg"
                alt="Caffe Latte Dua Carita"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
            <div className="bg-[#D94B26] p-2 overflow-hidden translate-y-4">
              <img
                src="/products/hazelnut-latte.jpg"
                alt="Hazelnut Latte Dua Carita"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </div>

          <div className="pt-4 divide-y divide-black/10 border-t border-b border-black/10">
            {PILLARS.map((item) => (
              <div
                key={item.code}
                className="story-reveal py-5 grid grid-cols-12 gap-4 items-baseline"
              >
                <span className="col-span-2 font-condensed text-2xl font-extrabold text-[#D94B26]">
                  {item.code}
                </span>
                <div className="col-span-10 space-y-1">
                  <h3 className="font-condensed text-xl font-bold uppercase tracking-wide text-[#140908]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4E49] leading-relaxed">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
