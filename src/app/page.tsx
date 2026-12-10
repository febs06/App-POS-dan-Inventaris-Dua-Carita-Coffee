import PortfolioNav from "@/components/portfolio/PortfolioNav";
import PortfolioHero from "@/components/portfolio/PortfolioHero";
import PortfolioStory from "@/components/portfolio/PortfolioStory";
import PortfolioMenu from "@/components/portfolio/PortfolioMenu";
import PortfolioEvents from "@/components/portfolio/PortfolioEvents";
import PortfolioCollaboration from "@/components/portfolio/PortfolioCollaboration";
import PortfolioFooter from "@/components/portfolio/PortfolioFooter";

export default function LandingPage() {
  return (
    <div
      id="top"
      className="min-h-screen bg-[#340807] text-[#F9F6F2] selection:bg-[#D94B26] selection:text-white overflow-x-clip"
    >
      <PortfolioNav />
      <main className="lg:pl-16">
        <PortfolioHero />
        <PortfolioStory />
        <PortfolioMenu />
        <PortfolioEvents />
        <PortfolioCollaboration />
        <PortfolioFooter />
      </main>
    </div>
  );
}
