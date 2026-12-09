import { getPublicCatalogData } from "@/lib/public-data";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { BookingFlow } from "@/components/booking/BookingFlow";

export const dynamic = "force-dynamic";

export default async function BookPage(props: {
  searchParams: Promise<{
    package?: string;
    artist?: string;
    assessment?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  const { artists, packages, addons, settings } = await getPublicCatalogData();

  return (
    <div className="min-h-screen bg-obsidian text-ivory">
      <Navbar />
      <main>
        <BookingFlow
          packages={packages}
          artists={artists}
          addons={addons}
          settings={settings}
          initialPackageSlug={searchParams.package}
          initialArtistId={searchParams.artist}
          initialAssessmentId={searchParams.assessment}
        />
      </main>
      <Footer />
    </div>
  );
}
