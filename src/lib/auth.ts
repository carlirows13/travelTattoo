import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { AdminUser } from "@/types/database";

export interface AuthenticatedAdmin {
  userId: string;
  email: string;
  adminRecord: AdminUser;
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return null;
    }

    const adminClient = createAdminSupabaseClient();
    const { data: adminRecord, error: adminError } = await adminClient
      .from("admin_users")
      .select("*")
      .ilike("email", user.email)
      .maybeSingle();

    if (adminError || !adminRecord) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email,
      adminRecord: adminRecord as AdminUser,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AuthenticatedAdmin> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return admin;
}
