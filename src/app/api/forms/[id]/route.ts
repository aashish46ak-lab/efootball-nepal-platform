import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await isAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.title !== undefined) updatePayload.title = String(body.title).trim();
    if (body.description !== undefined)
      updatePayload.description = body.description ? String(body.description).trim() : null;
    if (body.banner_url !== undefined) updatePayload.banner_url = body.banner_url || null;
    if (body.qr_code_url !== undefined) updatePayload.qr_code_url = body.qr_code_url || null;
    if (body.registration_fee !== undefined)
      updatePayload.registration_fee = Number(body.registration_fee || 0);
    if (body.max_slots !== undefined)
      updatePayload.max_slots = body.max_slots ? Number(body.max_slots) : null;
    if (body.status !== undefined && ["active", "ended"].includes(body.status))
      updatePayload.status = body.status;
    if (body.core_fields !== undefined) updatePayload.core_fields = body.core_fields;
    if (body.custom_fields !== undefined) updatePayload.custom_fields = body.custom_fields;

    const { data, error } = await supabase
      .from("tournament_forms")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ form: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update form";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await isAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("tournament_forms").delete().eq("id", id);

    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete form";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
