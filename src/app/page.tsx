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
      className="min-h-screen bg-[#260404] text-[#FBF7F4] selection:bg-white selection:text-[#4E0808] overflow-x-clip"
    >
      <PortfolioNav />
      <main>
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
