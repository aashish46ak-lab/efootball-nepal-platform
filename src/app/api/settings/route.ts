import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getSupabaseAdmin, getSupabasePublic } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabasePublic();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (error || !data) {
      return NextResponse.json({
        settings: {
          id: 1,
          org_name: "eFootball Nepal",
          logo_url: null,
          social_links: [],
        },
      });
    }

    return NextResponse.json({ settings: data });
  } catch {
    return NextResponse.json({
      settings: {
        id: 1,
        org_name: "eFootball Nepal",
        logo_url: null,
        social_links: [],
      },
    });
  }
}

async function saveSettings(req: NextRequest) {
  const admin = await isAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    const updatePayload: Record<string, unknown> = {
      id: 1,
      updated_at: new Date().toISOString(),
    };

    if (body.org_name !== undefined) {
      updatePayload.org_name = String(body.org_name).trim() || "eFootball Nepal";
    }
    if (body.logo_url !== undefined) {
      updatePayload.logo_url = body.logo_url || null;
    }
    if (body.social_links !== undefined) {
      updatePayload.social_links = Array.isArray(body.social_links) ? body.social_links : [];
    }

    const { data, error } = await supabase
      .from("site_settings")
      .upsert(updatePayload, { onConflict: "id" })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ settings: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return saveSettings(req);
}

export async function POST(req: NextRequest) {
  return saveSettings(req);
}
