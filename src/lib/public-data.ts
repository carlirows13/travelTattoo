import { createAdminSupabaseClient, hasSupabaseAdminConfig } from "@/lib/supabase/admin";
import { DEFAULT_STUDIO_SETTINGS, getStudioSettings } from "@/lib/settings";
import type { Addon, Artist, Package, StudioSettings } from "@/types/database";

export interface PublicCatalogData {
  artists: Artist[];
  packages: Package[];
  addons: Addon[];
  settings: StudioSettings;
}

export async function getPublicCatalogData(): Promise<PublicCatalogData> {
  if (!hasSupabaseAdminConfig()) {
    return {
      artists: [],
      packages: [],
      addons: [],
      settings: DEFAULT_STUDIO_SETTINGS,
    };
  }

  try {
    const supabase = createAdminSupabaseClient();
    const [settings, artistsRes, packagesRes, addonsRes] = await Promise.all([
      getStudioSettings(),
      supabase
        .from("artists")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("packages")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("addons")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
    ]);

    if (artistsRes.error) {
      console.error("[getPublicCatalogData] artists query failed:", artistsRes.error.message);
    }
    if (packagesRes.error) {
      console.error("[getPublicCatalogData] packages query failed:", packagesRes.error.message);
    }
    if (addonsRes.error) {
      console.error("[getPublicCatalogData] addons query failed:", addonsRes.error.message);
    }

    return {
      artists: (artistsRes.data || []) as Artist[],
      packages: (packagesRes.data || []) as Package[],
      addons: (addonsRes.data || []) as Addon[],
      settings,
    };
  } catch (err) {
    console.error("[getPublicCatalogData] unexpected error:", err);
    return {
      artists: [],
      packages: [],
      addons: [],
      settings: DEFAULT_STUDIO_SETTINGS,
    };
  }
}
