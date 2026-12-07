import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getSupabaseAdmin, getSupabasePublic } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const formId = req.nextUrl.searchParams.get("formId");
  const admin = await isAuthenticatedAdmin();

  try {
    if (admin) {
      const supabase = getSupabaseAdmin();
      let query = supabase
        .from("tournament_participants")
        .select("*")
        .order("created_at", { ascending: true });

      if (formId) query = query.eq("form_id", formId);
      const { data, error } = await query;
      if (error) throw error;
      return NextResponse.json({ participants: data || [] });
    } else {
      const supabase = getSupabasePublic();
      // Public viewers never receive submitter_ip or private payment screenshots
      let query = supabase
        .from("tournament_participants")
        .select(
          "id, form_id, registration_code, full_name, ingame_name, custom_answers, payment_choice, payment_status, created_at"
        )
        .order("created_at", { ascending: true });

      if (formId) query = query.eq("form_id", formId);
      const { data, error } = await query;
      if (error) throw error;
      return NextResponse.json({ participants: data || [] });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch participants";
    return NextResponse.json({ error: message, participants: [] }, { status: 500 });
  }
}

// Manual Player Addition by Admin
export async function POST(req: NextRequest) {
  const admin = await isAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const formId = String(body?.form_id || "");
    const fullName = String(body?.full_name || "").trim();
    const ingameName = String(body?.ingame_name || "").trim();

    if (!formId || !fullName || !ingameName) {
      return NextResponse.json(
        { error: "Tournament form, Player Name, and Ingame Name are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { count } = await supabase
      .from("tournament_participants")
      .select("*", { count: "exact", head: true })
      .eq("form_id", formId);

    const regCode = `EFN-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(4, "0")}`;
    const manualIpTag = `admin-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const { data, error } = await supabase
      .from("tournament_participants")
      .insert({
        form_id: formId,
        registration_code: regCode,
        full_name: fullName,
        ingame_name: ingameName,
        email: body?.email ? String(body.email).trim() : null,
        phone: body?.phone ? String(body.phone).trim() : null,
        custom_answers: body?.custom_answers || {},
        payment_choice: body?.payment_status === "paid" ? "pay_now" : "pay_later",
        payment_status: body?.payment_status === "paid" ? "paid" : "unpaid",
        submitter_ip: manualIpTag,
        added_by_admin: true,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ participant: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to add player";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
