export default function PortfolioStory() {
  const principles = [
    {
      number: "01",
      title: "100% Gula Aren Murni",
      body: "Dimasak langsung tanpa pengawet atau pemanis buatan agar manis legitnya terasa seimbang dan tidak menutupi karakter espresso.",
    },
    {
      number: "02",
      title: "Racikan Fresh di Setiap Booth",
      body: "Setiap cup maupun kemasan botol diracik segar menjelang penyajian agar aroma kopi, susu, matcha, dan cokelat tetap optimal.",
    },
    {
      number: "03",
      title: "Hadir untuk Dinikmati Bersama",
      body: "Tersedia mulai dari Cup Reguler di panggung bazaar, Botol 250 ML yang praktis dibawa, hingga Botol 1.000 ML untuk berbagi.",
    },
  ];

  return (
    <section
      id="cerita"
      className="bg-[#F9F6F2] text-[#1B1412] py-20 sm:py-28 px-4 sm:px-6 border-b border-black/[0.08]"
    >
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5C110F] block">
                Filosofi &amp; Cerita
              </span>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#1B1412] tracking-tight leading-[1.15]">
                Dua Sisi Cerita di Balik Setiap Seduhan.
              </h2>
            </div>

            <blockquote className="border-l-2 border-[#5C110F] pl-5 py-1 text-sm sm:text-base text-[#340807] font-medium italic leading-relaxed">
              &ldquo;Ketika seduhan kami bertemu dengan senyum dan obrolan Anda, di sanalah Dua Carita menjadi satu kisah yang bermakna.&rdquo;
            </blockquote>

            <div className="pt-2 flex items-center gap-3 text-xs text-[#786D68]">
              <span className="font-semibold text-[#1B1412]">Dua Carita Coffee</span>
              <span>&bull;</span>
              <span>Bandung, Jawa Barat</span>
            </div>
          </div>

          {/* Right Narrative & Numbered Editorial List */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4 text-sm sm:text-[15px] text-[#4A403C] leading-relaxed">
              <p>
                Setiap cangkir kopi selalu membawa dua sisi cerita. Cerita pertama lahir dari balik bar pop-up booth kami di Bandung—tentang ketelitian memilih biji kopi nusantara, menjaga konsistensi ekstraksi, dan meracik gula aren murni hingga manisnya terasa pas.
              </p>
              <p>
                Cerita kedua adalah milik Anda—para penikmat yang singgah di tengah riuhnya bazaar kampus, mencari teman obrolan santai bersama sahabat, atau membawa pulang botol kopi segar untuk menemani hari di kosan dan kantor.
              </p>
            </div>

            {/* Clean Hairline Specification List */}
            <div className="border-t border-black/[0.08]">
              {principles.map((item) => (
                <div
                  key={item.number}
                  className="py-5 border-b border-black/[0.08] grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline"
                >
                  <span className="sm:col-span-2 font-display font-bold text-xs tracking-widest text-[#5C110F] tabular-nums">
                    {item.number}
                  </span>
                  <h3 className="sm:col-span-4 font-display font-semibold text-sm sm:text-base text-[#1B1412]">
                    {item.title}
                  </h3>
                  <p className="sm:col-span-6 text-xs sm:text-sm text-[#6E625D] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
