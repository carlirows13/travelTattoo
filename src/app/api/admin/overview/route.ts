import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getStudioSettings } from "@/lib/settings";

export async function GET() {
  try {
    const admin = await requireAdmin();
    const supabase = createAdminSupabaseClient();

    const [
      settings,
      { data: bookings },
      { data: payments },
      { data: consultations },
      { data: artists },
      { data: packages },
      { data: addons },
      { data: blackouts },
      { data: assessments },
      { data: inquiries },
    ] = await Promise.all([
      getStudioSettings(),
      supabase
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("consultations").select("*"),
      supabase
        .from("artists")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase
        .from("packages")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase
        .from("addons")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase
        .from("blackout_dates")
        .select("*")
        .order("blocked_date", { ascending: true }),
      supabase
        .from("assessments")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("inquiries")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    // Generate short-lived signed URLs for private assessment reference images
    const assessmentsWithSignedUrls = await Promise.all(
      (assessments || []).map(async (assessment) => {
        const paths: string[] = Array.isArray(assessment.reference_image_paths)
          ? assessment.reference_image_paths
          : [];

        const signedUrls: string[] = [];
        for (const path of paths) {
          const { data: signed } = await supabase.storage
            .from("assessment-references")
            .createSignedUrl(path, 3600);
          if (signed?.signedUrl) {
            signedUrls.push(signed.signedUrl);
          }
        }

        return {
          ...assessment,
          signed_reference_urls: signedUrls,
        };
      })
    );

    return NextResponse.json({
      adminEmail: admin.email,
      settings,
      bookings: bookings || [],
      payments: payments || [],
      consultations: consultations || [],
      artists: artists || [],
      packages: packages || [],
      addons: addons || [],
      blackouts: blackouts || [],
      assessments: assessmentsWithSignedUrls,
      inquiries: inquiries || [],
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[GET /api/admin/overview]", err);
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
