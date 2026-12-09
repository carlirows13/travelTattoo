import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { ConfirmationClient } from "@/components/booking/ConfirmationClient";

export const dynamic = "force-dynamic";

export default async function BookingConfirmationPage(props: {
  searchParams: Promise<{
    reference?: string;
    token?: string;
    id?: string;
  }>;
}) {
  const searchParams = await props.searchParams;

  return (
    <div className="min-h-screen bg-obsidian text-ivory">
      <Navbar />
      <main>
        <ConfirmationClient
          initialReference={searchParams.reference || ""}
          initialToken={searchParams.token || ""}
          initialWompiId={searchParams.id}
        />
      </main>
      <Footer />
    </div>
  );
}
