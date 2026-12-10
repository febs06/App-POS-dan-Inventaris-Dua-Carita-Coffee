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
      className="min-h-screen bg-[#2E0605] text-[#FBF7F4] selection:bg-white selection:text-[#3A0706] overflow-x-clip"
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
