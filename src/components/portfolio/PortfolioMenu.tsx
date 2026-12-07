"use client";

import { useState } from "react";
import { MessageCircle, ArrowUpRight } from "lucide-react";

type PackagingKey = "cup" | "250ml" | "1000ml";

interface MenuItem {
  name: string;
  subtitle: string;
  category: "coffee" | "non-coffee";
  imageUrl: string;
  prices: Record<PackagingKey, number>;
}

const PACKAGING_OPTIONS: { key: PackagingKey; label: string; shortLabel: string }[] = [
  { key: "cup", label: "Cup Reguler", shortLabel: "Cup Reguler" },
  { key: "250ml", label: "Botol 250 ML", shortLabel: "Botol 250 ML" },
  { key: "1000ml", label: "Botol 1.000 ML", shortLabel: "Botol 1 L" },
];

const MENU_ITEMS: MenuItem[] = [
  {
    name: "Dua Carita Signature",
    subtitle: "(Our Signature Carita)",
    category: "coffee",
    imageUrl: "/products/dua-carita-signature.jpg",
    prices: { cup: 10000, "250ml": 13000, "1000ml": 47000 },
  },
  {
    name: "Aren Latte",
    subtitle: "(Sweet • Creamy • Indonesian)",
    category: "coffee",
    imageUrl: "/products/aren-latte.jpg",
    prices: { cup: 13000, "250ml": 15000, "1000ml": 55000 },
  },
  {
    name: "Hazelnut Latte",
    subtitle: "(Nutty • Creamy • Rich)",
    category: "coffee",
    imageUrl: "/products/hazelnut-latte.jpg",
    prices: { cup: 13000, "250ml": 15000, "1000ml": 55000 },
  },
  {
    name: "Choco Blend",
    subtitle: "(Chocolately • Creamy • Indulgent)",
    category: "coffee",
    imageUrl: "/products/choco-blend.jpg",
    prices: { cup: 15000, "250ml": 15000, "1000ml": 55000 },
  },
  {
    name: "Caffe Latte",
    subtitle: "(Smooth • Creamy • Classic)",
    category: "coffee",
    imageUrl: "/products/caffe-latte.jpg",
    prices: { cup: 13000, "250ml": 15000, "1000ml": 55000 },
  },
  {
    name: "Matcha Latte",
    subtitle: "(Creamy • Fresh • Smooth)",
    category: "non-coffee",
    imageUrl: "/products/matcha-latte.jpg",
    prices: { cup: 16000, "250ml": 15000, "1000ml": 55000 },
  },
  {
    name: "Midnight Choco",
    subtitle: "(Rich Cocoa • Creamy • Smooth)",
    category: "non-coffee",
    imageUrl: "/products/choco-blend.jpg",
    prices: { cup: 16000, "250ml": 16000, "1000ml": 55000 },
  },
];

function formatRupiah(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export default function PortfolioMenu() {
  const [packaging, setPackaging] = useState<PackagingKey>("cup");

  const activePack =
    PACKAGING_OPTIONS.find((opt) => opt.key === packaging) ?? PACKAGING_OPTIONS[0];
  const coffeeItems = MENU_ITEMS.filter((item) => item.category === "coffee");
  const nonCoffeeItems = MENU_ITEMS.filter((item) => item.category === "non-coffee");

  const renderMenuRow = (item: MenuItem) => {
    const price = item.prices[packaging];
    const waText = `Halo Dua Carita Coffee, saya ingin tanya/pesan ${item.name} (${activePack.label} - ${formatRupiah(price)}).`;
    const waUrl = `https://wa.me/6282119718463?text=${encodeURIComponent(waText)}`;

    return (
      <div
        key={item.name}
        className="group py-4 sm:py-5 border-b border-black/[0.08] last:border-b-0 flex items-center gap-3.5 sm:gap-5"
      >
        {/* Real Product Thumbnail */}
        <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl overflow-hidden bg-[#EFECE8] border border-black/[0.08] shrink-0">
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        {/* Leader Line Row & Meta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 sm:gap-3">
            <h4 className="font-display font-semibold text-sm sm:text-base text-[#1B1412] shrink-0">
              {item.name}
            </h4>
            <span
              aria-hidden="true"
              className="flex-1 border-b border-dashed border-[#340807]/25 min-w-[16px] -translate-y-1"
            />
            <span className="font-sans font-bold text-sm sm:text-base text-[#5C110F] tabular-nums shrink-0">
              {formatRupiah(price)}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#786D68] italic">{item.subtitle}</p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C110F] hover:text-[#751714] transition-colors"
            >
              <MessageCircle className="h-3 w-3" />
              <span>Tanya / Pesan</span>
            </a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section id="menu" className="bg-white text-[#1B1412] py-20 sm:py-28 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Editorial Poster Container */}
        <div className="rounded-[28px] bg-[#F9F6F2] border border-black/[0.08] overflow-hidden">
          {/* Deep Burgundy Poster Header */}
          <div className="bg-[#340807] text-[#FBF7F2] px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#DFC8BC] block">
                Dua Carita Coffee &bull; Bandung
              </span>
              <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-[42px] tracking-tight leading-none">
                OUR MENU
              </h2>
              <p className="text-xs sm:text-sm text-[#D4C1B6] max-w-md pt-1">
                Choose your carita. Every Carita tells a different story.
              </p>
            </div>

            {/* Sleek Packaging Price Pill Toggle */}
            <div
              role="tablist"
              aria-label="Pilih Ukuran Kemasan"
              className="inline-flex flex-wrap sm:flex-nowrap p-1 rounded-full bg-white/10 border border-white/15 self-start md:self-auto"
            >
              {PACKAGING_OPTIONS.map((opt) => {
                const isActive = packaging === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setPackaging(opt.key)}
                    className={`px-3.5 sm:px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? "bg-[#F9F6F2] text-[#340807]"
                        : "text-[#E6D6CD] hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu Poster Body */}
          <div className="p-6 sm:p-10 space-y-10">
            {/* Active Packaging Price Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.08] text-xs text-[#6E625D]">
              <span>
                Menampilkan harga untuk{" "}
                <strong className="text-[#1B1412] font-semibold">
                  {activePack.label}
                </strong>
              </span>
              <span className="tabular-nums text-[11px] font-medium text-[#786D68]">
                7 Menu Aktif &bull; Fresh Brewed
              </span>
            </div>

            {/* Coffee Series */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-xs sm:text-sm uppercase tracking-[0.18em] text-[#5C110F]">
                  Coffee Series
                </h3>
                <span className="text-[11px] font-medium text-[#786D68] tabular-nums">
                  05 Varian
                </span>
              </div>
              <div className="bg-white rounded-[20px] border border-black/[0.07] px-4 sm:px-6">
                {coffeeItems.map(renderMenuRow)}
              </div>
            </div>

            {/* Non-Coffee Series */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold text-xs sm:text-sm uppercase tracking-[0.18em] text-[#5C110F]">
                  Non-Coffee Series
                </h3>
                <span className="text-[11px] font-medium text-[#786D68] tabular-nums">
                  02 Varian
                </span>
              </div>
              <div className="bg-white rounded-[20px] border border-black/[0.07] px-4 sm:px-6">
                {nonCoffeeItems.map(renderMenuRow)}
              </div>
            </div>
          </div>
        </div>

        {/* 1.000 ML Sharing Callout */}
        <div className="rounded-[24px] bg-[#340807] text-[#FBF7F2] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DFC8BC] block">
              Botol 1.000 ML &bull; Ready to Share
            </span>
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#FBF7F2]">
              Stok Kopi Segar untuk Kosan, Kantor, atau Acara Keluarga
            </h3>
            <p className="text-xs sm:text-sm text-[#D4C1B6] leading-relaxed">
              Diracik fresh tanpa bahan pengawet, tahan 4&ndash;5 hari di dalam lemari es. Mulai Rp 47.000 untuk Dua Carita Signature dan Rp 55.000 untuk varian lainnya.
            </p>
          </div>
          <a
            href="https://wa.me/6282119718463?text=Halo%20Dua%20Carita%20Coffee%2C%20saya%20ingin%20pesan%20kemasan%20Botol%201.000%20ML..."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#F9F6F2] hover:bg-white text-[#340807] font-display font-semibold text-xs sm:text-sm shrink-0 transition-colors"
          >
            <span>Pesan Botol 1 L via WhatsApp</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
