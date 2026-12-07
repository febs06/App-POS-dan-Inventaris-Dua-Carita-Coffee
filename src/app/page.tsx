import PortfolioNav from "@/components/portfolio/PortfolioNav";
import PortfolioHero from "@/components/portfolio/PortfolioHero";
import PortfolioStory from "@/components/portfolio/PortfolioStory";
import PortfolioMenu from "@/components/portfolio/PortfolioMenu";
import PortfolioEvents from "@/components/portfolio/PortfolioEvents";
import PortfolioCollaboration from "@/components/portfolio/PortfolioCollaboration";
import PortfolioFooter from "@/components/portfolio/PortfolioFooter";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#F9F6F2] text-[#1B1412] selection:bg-[#5C110F] selection:text-[#FBF7F2]">
      <PortfolioNav />
      <PortfolioHero />
      <PortfolioStory />
      <PortfolioMenu />
      <PortfolioEvents />
      <PortfolioCollaboration />
      <PortfolioFooter />
    </main>
  );
}
