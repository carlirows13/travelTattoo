import { getPublicCatalogData } from "@/lib/public-data";
import { Navbar } from "@/components/home/Navbar";
import { HeroSection } from "@/components/home/HeroSection";
import { PriceComparisonSection } from "@/components/home/PriceComparisonSection";
import { StudioArtistsSection } from "@/components/home/StudioArtistsSection";
import { AssessmentSection } from "@/components/home/AssessmentSection";
import { PackagesSection } from "@/components/home/PackagesSection";
import { PainManagementSection } from "@/components/home/PainManagementSection";
import { ContactSection } from "@/components/home/ContactSection";
import { FloatingWhatsApp } from "@/components/home/FloatingWhatsApp";
import { Footer } from "@/components/home/Footer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { artists, packages, addons } = await getPublicCatalogData();

  return (
    <div className="min-h-screen bg-obsidian text-ivory">
      <Navbar />
      <main>
        <HeroSection />
        <PriceComparisonSection />
        <StudioArtistsSection artists={artists} />
        <AssessmentSection />
        <PackagesSection packages={packages} />
        <PainManagementSection addons={addons} />
        <ContactSection artists={artists} />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
