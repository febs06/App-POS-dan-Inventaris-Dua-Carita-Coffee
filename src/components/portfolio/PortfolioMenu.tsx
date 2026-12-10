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

const PACKAGING_TABS: { key: PackagingKey; label: string; sub: string }[] = [
  { key: "cup", label: "Cup Reguler", sub: "12 Oz" },
  { key: "botol250", label: "Botol 250 ML", sub: "Siap Minum" },
  { key: "botol1000", label: "Botol 1.000 ML", sub: "Sharing 1 L" },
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
    tagline: "(Chocolately • Creamy • Indulgent)",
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
    name: "Matcha Latte",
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
        y: 18,
        duration: 0.6,
        ease: "power2.out",
        stagger: 0.05,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 72%",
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
        className={`menu-row group py-4 sm:py-5 rounded-2xl transition-colors cursor-pointer px-3 -mx-3 ${
          isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
        }`}
      >
        <div className="flex items-center gap-3.5">
          {/* Mobile Thumbnail */}
          <div className="lg:hidden h-12 w-12 shrink-0 rounded-xl overflow-hidden bg-[#240404] border border-white/15">
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2.5 sm:gap-3">
              <h4 className="font-display font-medium text-base sm:text-xl text-white truncate">
                {item.name}
              </h4>
              {item.isComingSoon && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[10px] font-semibold tracking-wide shrink-0">
                  Coming Soon
                </span>
              )}
              {/* Signature Canva White Leader Line */}
              <span className="hidden sm:block flex-1 h-[2px] bg-white/70 group-hover:bg-white transition-colors translate-y-[-3px]" />
              <span className="font-display font-bold text-base sm:text-xl text-white tabular-nums shrink-0 ml-auto">
                {formatPrice(price)}
              </span>
            </div>

            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs sm:text-sm text-[#E6D4CC] font-normal">
                {item.tagline}
              </p>
              <a
                href={`https://wa.me/6281280823100?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75 hover:text-white shrink-0"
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
      className="relative text-[#FBF7F4] py-24 sm:py-32 px-5 sm:px-10"
      style={{
        background:
          "radial-gradient(ellipse 80% 70% at 80% 25%, #6F120F 0%, #480A08 45%, #2A0504 100%)",
      }}
    >
      {/* Diagonal Top Cut */}
      <div
        aria-hidden="true"
        className="absolute -top-9 left-0 right-0 h-10 bg-[#3B0807] pointer-events-none"
        style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }}
      />

      <div className="max-w-[1340px] mx-auto space-y-12">
        {/* Header mirroring Dua Carita's Canva Poster */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 border-b border-white/15">
          <div className="space-y-3">
            <p className="font-serif italic text-base sm:text-lg text-[#EBDAD3]">
              &ldquo;Choose your carita. Every Carita tells a different story. Which one will you sip today?&rdquo;
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-5xl tracking-[-0.02em] text-white">
              Daftar{" "}
              <span className="font-serif italic font-normal text-[1.12em]">
                Carita
              </span>{" "}
              Kami
            </h2>
          </div>

          {/* Clean Pill Packaging Switcher */}
          <div className="inline-flex flex-wrap p-1 rounded-full bg-black/25 border border-white/15 self-start lg:self-end">
            {PACKAGING_TABS.map((tab) => {
              const active = packaging === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPackaging(tab.key)}
                  className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-[#3A0706] font-semibold"
                      : "text-white/75 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Canva Poster Menu List (Left 8) + Velvet Spotlight Card (Right 4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-8 space-y-12">
            {/* Coffee Series */}
            <div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-white mb-4">
                Coffee Series
              </h3>
              <div className="space-y-1">
                {coffeeItems.map((item) => renderRow(item))}
              </div>
            </div>

            {/* Non-Coffee Series */}
            <div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-white mb-4">
                Non-Coffee Series
              </h3>
              <div className="space-y-1">
                {nonCoffeeItems.map((item) => renderRow(item))}
              </div>
            </div>
          </div>

          {/* Right: Sticky Desktop Spotlight Card */}
          <div className="hidden lg:block lg:col-span-4 sticky top-24">
            <div className="rounded-[26px] bg-black/25 backdrop-blur-sm border border-white/15 p-5 space-y-5">
              <div className="flex items-center justify-between text-xs text-[#E6D4CC]">
                <span className="font-serif italic text-sm">
                  {activeItem.series === "coffee" ? "Coffee Series" : "Non-Coffee Series"}
                </span>
                <span className="font-medium text-white/80">{currentTab.label}</span>
              </div>

              <div className="aspect-square w-full rounded-2xl overflow-hidden bg-[#240404] border border-white/10">
                <img
                  key={activeItem.imageUrl}
                  src={activeItem.imageUrl}
                  alt={activeItem.name}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-display font-bold text-lg text-white">
                    {activeItem.name}
                  </h4>
                  <span className="font-display font-bold text-lg text-white tabular-nums">
                    {formatPrice(activeItem.prices[packaging])}
                  </span>
                </div>
                <p className="text-xs text-[#E6D4CC]">{activeItem.tagline}</p>
              </div>

              <a
                href={`https://wa.me/6281280823100?text=${encodeURIComponent(
                  `Halo Dua Carita Coffee, saya ingin memesan ${activeItem.name} (${currentTab.label} - ${formatPrice(activeItem.prices[packaging])}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-white hover:bg-[#F7F3EF] text-[#3A0706] font-display font-semibold text-xs sm:text-sm transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Pesan via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
