import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getSupabaseAdmin, getSupabasePublic } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const suffix = Math.random().toString(36).substring(2, 6);
  return `${base || "tournament"}-${suffix}`;
}

export async function GET() {
  try {
    const admin = await isAuthenticatedAdmin();
    if (admin) {
      const supabase = getSupabaseAdmin();
      const { data: forms, error } = await supabase
        .from("tournament_forms")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return NextResponse.json({ forms: forms || [] });
    } else {
      const supabase = getSupabasePublic();
      const { data: forms, error } = await supabase
        .from("tournament_forms")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return NextResponse.json({ forms: forms || [] });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load forms";
    return NextResponse.json({ error: message, forms: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = await isAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body?.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Tournament title is required." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const payload = {
      title,
      slug: slugify(title),
      description: body?.description ? String(body.description).trim() : null,
      banner_url: body?.banner_url || null,
      qr_code_url: body?.qr_code_url || null,
      registration_fee: Number(body?.registration_fee || 0),
      max_slots: body?.max_slots ? Number(body.max_slots) : null,
      status: "active",
      core_fields: body?.core_fields || {
        name: true,
        ingame_name: true,
        payment_status: true,
        email: false,
        phone: false,
      },
      custom_fields: Array.isArray(body?.custom_fields) ? body.custom_fields : [],
    };

    const { data, error } = await supabase
      .from("tournament_forms")
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ form: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create form";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
