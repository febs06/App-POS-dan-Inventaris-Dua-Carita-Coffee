"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, MessageSquare } from "lucide-react";

type PackagingKey = "cup" | "botol250" | "botol1000";

interface MenuItem {
  name: string;
  series: "coffee" | "non-coffee";
  tagline: string;
  imageUrl: string;
  isComingSoon?: boolean;
  prices: Record<PackagingKey, number>;
}

const PACKAGING_TABS: { key: PackagingKey; label: string }[] = [
  { key: "cup", label: "Cup Reguler" },
  { key: "botol250", label: "Botol 250 ML" },
  { key: "botol1000", label: "Botol 1.000 ML" },
];

const MENU_ITEMS: MenuItem[] = [
  {
    name: "Dua Carita Signature",
    series: "coffee",
    tagline: "(Our Signature Carita)",
    imageUrl: "/products/dua-carita-signature.jpg",
    prices: { cup: 10000, botol250: 13000, botol1000: 47000 },
  },
  {
    name: "Aren Latte",
    series: "coffee",
    tagline: "(Sweet • Creamy • Indonesian)",
    imageUrl: "/products/aren-latte.jpg",
    prices: { cup: 13000, botol250: 15000, botol1000: 55000 },
  },
  {
    name: "Hazelnut Latte",
    series: "coffee",
    tagline: "(Nutty • Creamy • Rich)",
    imageUrl: "/products/hazelnut-latte.jpg",
    prices: { cup: 13000, botol250: 15000, botol1000: 55000 },
  },
  {
    name: "Choco Blend",
    series: "coffee",
    tagline: "(Chocolaty • Creamy • Indulgent)",
    imageUrl: "/products/choco-blend.jpg",
    prices: { cup: 15000, botol250: 15000, botol1000: 55000 },
  },
  {
    name: "Caffe Latte",
    series: "coffee",
    tagline: "(Smooth • Creamy • Classic)",
    imageUrl: "/products/caffe-latte.jpg",
    prices: { cup: 13000, botol250: 15000, botol1000: 55000 },
  },
  {
    name: "Heavenly Matcha",
    series: "non-coffee",
    tagline: "(Creamy • Fresh • Smooth)",
    imageUrl: "/products/matcha-latte.jpg",
    prices: { cup: 16000, botol250: 15000, botol1000: 55000 },
  },
  {
    name: "Midnight Choco",
    series: "non-coffee",
    tagline: "(Rich Cocoa • Creamy • Smooth)",
    imageUrl: "/products/choco-blend.jpg",
    isComingSoon: true,
    prices: { cup: 16000, botol250: 16000, botol1000: 55000 },
  },
];

function formatPrice(val: number) {
  return `Rp ${val.toLocaleString("id-ID")}`;
}

export default function PortfolioMenu() {
  const [packaging, setPackaging] = useState<PackagingKey>("cup");
  const [activeItem, setActiveItem] = useState<MenuItem>(MENU_ITEMS[0]);
  const sectionRef = useRef<HTMLElement>(null);

  const coffeeItems = MENU_ITEMS.filter((i) => i.series === "coffee");
  const nonCoffeeItems = MENU_ITEMS.filter((i) => i.series === "non-coffee");
  const currentTab = PACKAGING_TABS.find((t) => t.key === packaging)!;

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".menu-row", {
        opacity: 0,
        y: 16,
        duration: 0.55,
        ease: "power2.out",
        stagger: 0.05,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const renderRow = (item: MenuItem) => {
    const isSelected = activeItem.name === item.name;
    const price = item.prices[packaging];
    const waText = encodeURIComponent(
      `Halo Dua Carita Coffee, saya ingin pesan ${item.name} (${currentTab.label} - ${formatPrice(price)}).`
    );

    return (
      <div
        key={item.name}
        onMouseEnter={() => setActiveItem(item)}
        onClick={() => setActiveItem(item)}
        className={`menu-row group py-3.5 sm:py-4 rounded-xl transition-colors cursor-pointer px-3 -mx-3 ${
          isSelected ? "bg-white/[0.09]" : "hover:bg-white/[0.04]"
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="lg:hidden h-12 w-12 shrink-0 rounded-xl overflow-hidden bg-white p-0.5">
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover rounded-[10px]"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2 sm:gap-3">
              <h4 className="font-display font-medium text-base sm:text-xl text-white leading-snug">
                {item.name}
              </h4>
              {item.isComingSoon && (
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full border border-white/50 text-white text-[10px] font-semibold uppercase tracking-wider shrink-0">
                  Coming Soon
                </span>
              )}
              {/* Signature Canva Solid White Leader Line */}
              <span className="hidden sm:block flex-1 h-[2px] bg-white/80 group-hover:bg-white transition-colors translate-y-[-3px]" />
              <span className="font-display font-bold text-base sm:text-xl text-white tabular-nums shrink-0 ml-auto">
                {formatPrice(price)}
              </span>
            </div>

            <div className="mt-1 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <p className="text-xs sm:text-sm text-[#EBD8D0]">{item.tagline}</p>
                {item.isComingSoon && (
                  <span className="sm:hidden px-2 py-0.5 rounded-full border border-white/50 text-white text-[10px] font-semibold uppercase tracking-wider">
                    Coming Soon
                  </span>
                )}
              </div>
              <a
                href={`https://wa.me/6281280823100?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-0 sm:py-0 rounded-full bg-white/10 sm:bg-transparent text-[11px] font-medium text-white/90 sm:text-white/75 hover:text-white shrink-0"
              >
                <span>Pesan</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="menu"
      ref={sectionRef}
      className="relative py-14 sm:py-24 px-4 sm:px-8 border-t border-white/10"
      style={{
        background:
          "radial-gradient(ellipse 80% 70% at 78% 25%, #75110F 0%, #480807 48%, #260404 100%)",
      }}
    >
      {/* Living Canva "OUR MENU" Poster Container */}
      <div className="max-w-[1280px] mx-auto rounded-[28px] overflow-hidden border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.45)] flex flex-col md:flex-row">
        {/* Iconic White Vertical "OUR MENU" Strip (exact Dua Carita Canva Poster motif) */}
        <div className="md:w-20 lg:w-24 bg-white text-[#1A0404] flex md:flex-col items-center justify-between md:justify-center px-6 py-4 md:py-10 shrink-0 select-none">
          <span className="font-display font-extrabold text-xl md:text-4xl lg:text-[2.75rem] tracking-[0.28em] md:tracking-[0.26em] uppercase md:[writing-mode:vertical-rl] md:rotate-180 leading-none">
            OUR MENU
          </span>
          <span className="md:hidden text-[11px] font-serif italic text-[#530C0A]">
            Choose your carita
          </span>
        </div>

        {/* Velvet Crimson Menu Body */}
        <div
          className="flex-1 p-6 sm:p-10 lg:p-12 space-y-10"
          style={{
            background:
              "radial-gradient(ellipse 85% 75% at 85% 30%, #7C1311 0%, #4A0908 50%, #2C0505 100%)",
          }}
        >
          {/* Poster Header + Packaging Toggle */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/15">
            <div className="space-y-2 max-w-xl">
              <p className="font-serif italic text-base sm:text-lg text-[#F0DFD8]">
                &ldquo;Choose your carita. Every Carita tells a different story. Which one will you sip today?&rdquo;
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-4xl text-white tracking-tight">
                Pilihan{" "}
                <span className="inline-block font-normal">
                  <span className="font-script text-[1.4em] leading-none -mr-1">C</span>
                  <span className="font-serif italic text-[1.06em]">arita</span>
                </span>{" "}
                Hari Ini
              </h2>
            </div>

            <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex p-1 rounded-2xl sm:rounded-full bg-black/25 border border-white/20 self-start lg:self-end gap-1">
              {PACKAGING_TABS.map((tab) => {
                const active = packaging === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPackaging(tab.key)}
                    className={`px-2 sm:px-4 py-2 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-medium transition-colors cursor-pointer text-center whitespace-nowrap ${
                      active
                        ? "bg-white text-[#4A0908] font-semibold"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu List + Desktop Polaroid Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-10">
              <div>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-white mb-3">
                  Coffee Series
                </h3>
                <div className="space-y-1">
                  {coffeeItems.map((item) => renderRow(item))}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-white mb-3">
                  Non-Coffee Series
                </h3>
                <div className="space-y-1">
                  {nonCoffeeItems.map((item) => renderRow(item))}
                </div>
              </div>
            </div>

            {/* Right: Crisp White Polaroid Preview Card */}
            <div className="hidden lg:block lg:col-span-4 sticky top-24">
              <div className="bg-white text-[#2A0504] p-3.5 pb-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] space-y-4 rotate-1">
                <div className="aspect-square w-full overflow-hidden bg-[#260404]">
                  <img
                    key={activeItem.imageUrl}
                    src={activeItem.imageUrl}
                    alt={activeItem.name}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>

                <div className="px-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-display font-bold text-base text-[#3A0706]">
                      {activeItem.name}
                    </h4>
                    <span className="font-display font-bold text-base text-[#530C0A] tabular-nums">
                      {formatPrice(activeItem.prices[packaging])}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5651]">
                    {activeItem.tagline} • {currentTab.label}
                  </p>
                </div>

                <a
                  href={`https://wa.me/6281280823100?text=${encodeURIComponent(
                    `Halo Dua Carita Coffee, saya ingin memesan ${activeItem.name} (${currentTab.label} - ${formatPrice(activeItem.prices[packaging])}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#4C0908] hover:bg-[#660F0D] text-white font-display font-semibold text-xs transition-colors"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Pesan via WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
