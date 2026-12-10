"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const CHAPTERS = [
  {
    chapter: "Chapter 01",
    title: "Hazelnut Latte — Carita Pertama Kami",
    text: "Setiap Carita punya awalnya. Dari satu racikan pertama Hazelnut Latte di Agustus 2026, lahirlah rasa-rasa lain yang kini menemani hari-harimu.",
  },
  {
    chapter: "Chapter 02",
    title: "Satu hari, banyak Carita",
    text: "Di hari pertama kami membuka booth bazaar MOKA-KU UPI Cibiru, lebih dari 150 gelas tersaji dari pesanan pertama hingga tegukan terakhir.",
  },
  {
    chapter: "Chapter 03",
    title: "The Carita continues",
    text: "Dari meja racik kami di Bandung hingga sampai ke tangan pelanggan di Bogor—perjalanan ini baru saja dimulai.",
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
        y: 28,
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
      className="relative bg-[#F7F3EF] text-[#240605] py-24 sm:py-32 px-5 sm:px-10"
    >
      {/* Soft Diagonal Editorial Cut */}
      <div
        aria-hidden="true"
        className="absolute -top-9 left-0 right-0 h-10 bg-[#F7F3EF] pointer-events-none"
        style={{ clipPath: "polygon(0 100%, 100% 0, 100% 100%)" }}
      />

      <div className="max-w-[1340px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left Poetic Narrative */}
        <div className="lg:col-span-5 space-y-6">
          <span className="story-reveal font-serif italic text-lg text-[#530C0A] block">
            Di Balik Setiap Carita
          </span>

          <h2 className="story-reveal font-display font-bold text-3xl sm:text-5xl leading-[1.1] tracking-[-0.02em] text-[#240605]">
            Sebuah cerita selalu dimulai dari{" "}
            <span className="font-serif italic font-medium text-[#530C0A]">
              sesuatu yang sederhana.
            </span>
          </h2>

          <p className="story-reveal text-sm sm:text-base text-[#5E4E49] leading-relaxed">
            Pernahkah kamu berpikir, apa yang terjadi sebelum sebuah{" "}
            <span className="font-serif italic text-base text-[#3A0706]">Carita</span>{" "}
            sampai ke tanganmu? Dari memilih biji kopi, menakar gula aren murni,
            hingga menyapa setiap pembeli di balik meja booth—semuanya diracik
            agar setiap tegukan terasa dekat.
          </p>

          <div className="story-reveal pt-2 grid grid-cols-2 gap-3">
            <div className="rounded-2xl overflow-hidden bg-white p-1.5 border border-black/[0.07]">
              <img
                src="/products/hazelnut-latte.jpg"
                alt="Hazelnut Latte — Carita Pertama Kami"
                className="w-full aspect-[4/3] object-cover rounded-xl"
              />
            </div>
            <div className="rounded-2xl overflow-hidden bg-white p-1.5 border border-black/[0.07] translate-y-4">
              <img
                src="/products/matcha-latte.jpg"
                alt="Matcha Latte Dua Carita"
                className="w-full aspect-[4/3] object-cover rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Right Chapters Timeline */}
        <div className="lg:col-span-7 lg:pt-8 divide-y divide-black/10 border-t border-b border-black/10">
          {CHAPTERS.map((item) => (
            <div
              key={item.chapter}
              className="story-reveal py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
            >
              <span className="sm:col-span-3 font-serif italic text-lg font-medium text-[#530C0A]">
                {item.chapter}
              </span>
              <div className="sm:col-span-9 space-y-2">
                <h3 className="font-display font-bold text-lg sm:text-xl text-[#240605]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5E4E49] leading-relaxed">
                  {item.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
