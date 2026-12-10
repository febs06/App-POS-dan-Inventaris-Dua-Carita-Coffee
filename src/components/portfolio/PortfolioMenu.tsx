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
  isNew?: boolean;
  prices: Record<PackagingKey, number>;
}

const PACKAGING_TABS: { key: PackagingKey; label: string; sub: string }[] = [
  { key: "cup", label: "Cup Reguler", sub: "12 Oz • Es" },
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
    isNew: true,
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
        x: -24,
        duration: 0.6,
        ease: "power3.out",
        stagger: 0.06,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 72%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const renderRow = (item: MenuItem, idx: number) => {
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
        className={`menu-row group py-4 sm:py-5 border-b border-white/12 transition-colors cursor-pointer ${
          isSelected ? "bg-white/[0.04] -mx-3 px-3" : "hover:bg-white/[0.025] -mx-3 px-3"
        }`}
      >
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Mobile Thumbnail */}
          <div className="lg:hidden h-12 w-12 shrink-0 overflow-hidden bg-[#140908] border border-white/15">
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2.5 sm:gap-3">
              <span className="hidden sm:inline font-condensed text-xs font-bold text-[#D94B26] tabular-nums w-5 shrink-0">
                0{idx + 1}
              </span>
              <h4 className="font-condensed font-extrabold uppercase text-xl sm:text-2xl tracking-wide text-[#F9F6F2] group-hover:text-white truncate">
                {item.name}
              </h4>
              {item.isNew && (
                <span className="px-2 py-0.5 bg-[#D94B26] text-white font-condensed text-[10px] font-extrabold uppercase tracking-widest shrink-0">
                  Coming Soon
                </span>
              )}
              {/* Editorial Canva Leader Line */}
              <span className="hidden sm:block flex-1 border-b-2 border-white/30 group-hover:border-[#D94B26] transition-colors translate-y-[-4px]" />
              <span className="font-condensed font-extrabold text-xl sm:text-2xl text-[#F9F6F2] tabular-nums shrink-0 ml-auto">
                {formatPrice(price)}
              </span>
            </div>

            <div className="mt-1 sm:pl-8 flex items-center justify-between gap-2">
              <p className="text-xs sm:text-sm text-[#D8C4BA]">{item.tagline}</p>
              <a
                href={`https://wa.me/6281280823100?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#F5C7B8] hover:text-white shrink-0"
              >
                <span>Pesan</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#D94B26]" />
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
      className="relative bg-[#340807] text-[#F9F6F2] py-24 sm:py-32 px-4 sm:px-8"
    >
      {/* Sharp Diagonal Top Transition */}
      <div
        aria-hidden="true"
        className="absolute -top-10 left-0 right-0 h-11 bg-[#340807] pointer-events-none"
        style={{ clipPath: "polygon(0 0, 100% 100%, 0 100%)" }}
      />

      <div className="max-w-[1380px] mx-auto space-y-12">
        {/* Header + Packaging Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 border-b border-white/15">
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-[#F5C7B8]">
              <span>02 / Daftar Harga</span>
              <span className="h-[2px] w-10 bg-[#D94B26]" />
            </div>
            <h2 className="font-condensed font-extrabold uppercase text-5xl sm:text-7xl leading-[0.88] tracking-[-0.02em] text-white">
              Our Menu<span className="text-[#D94B26]">.</span>
            </h2>
          </div>

          {/* Packaging Price Switcher */}
          <div className="inline-flex flex-wrap p-1 bg-[#140908] border border-white/15 self-start lg:self-end">
            {PACKAGING_TABS.map((tab) => {
              const active = packaging === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPackaging(tab.key)}
                  className={`px-4 sm:px-5 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[#D94B26] text-white"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  <span className="block font-condensed text-sm sm:text-base font-extrabold uppercase tracking-wider leading-none">
                    {tab.label}
                  </span>
                  <span
                    className={`block text-[10px] mt-1 ${
                      active ? "text-white/90" : "text-white/40"
                    }`}
                  >
                    {tab.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Split: Menu Board (Left 8) + Sticky Visual Preview (Right 4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Canva Poster-Style Price List */}
          <div className="lg:col-span-8 space-y-12">
            {/* Coffee Series */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-white">
                  Coffee Series
                </h3>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5C7B8]">
                  05 Varian
                </span>
              </div>
              <div className="border-t-2 border-white/30">
                {coffeeItems.map((item, idx) => renderRow(item, idx))}
              </div>
            </div>

            {/* Non-Coffee Series */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-white">
                  Non-Coffee Series
                </h3>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5C7B8]">
                  02 Varian
                </span>
              </div>
              <div className="border-t-2 border-white/30">
                {nonCoffeeItems.map((item, idx) =>
                  renderRow(item, idx + coffeeItems.length)
                )}
              </div>
            </div>
          </div>

          {/* Right: Sticky Desktop Spotlight Card */}
          <div className="hidden lg:block lg:col-span-4 sticky top-24">
            <div className="bg-[#140908] border border-white/15 p-5 space-y-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C7B8]">
                <span>{activeItem.series === "coffee" ? "Coffee Series" : "Non-Coffee Series"}</span>
                <span>{currentTab.label}</span>
              </div>

              <div className="aspect-[4/4] w-full overflow-hidden bg-[#220B0A] border border-white/10">
                <img
                  key={activeItem.imageUrl}
                  src={activeItem.imageUrl}
                  alt={activeItem.name}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-condensed text-2xl font-extrabold uppercase tracking-wide text-white">
                    {activeItem.name}
                  </h4>
                  <span className="font-condensed text-2xl font-extrabold text-[#D94B26] tabular-nums">
                    {formatPrice(activeItem.prices[packaging])}
                  </span>
                </div>
                <p className="text-xs text-[#D8C4BA]">{activeItem.tagline}</p>
              </div>

              <a
                href={`https://wa.me/6281280823100?text=${encodeURIComponent(
                  `Halo Dua Carita Coffee, saya ingin memesan ${activeItem.name} (${currentTab.label} - ${formatPrice(activeItem.prices[packaging])}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-[#D94B26] hover:bg-[#EB5A34] text-white font-condensed font-extrabold uppercase tracking-[0.14em] text-sm transition-colors"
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
