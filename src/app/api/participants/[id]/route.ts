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
    const paymentStatus = body?.payment_status === "paid" ? "paid" : "unpaid";

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("tournament_participants")
      .update({ payment_status: paymentStatus })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ participant: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update payment status";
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
    const { error } = await supabase.from("tournament_participants").delete().eq("id", id);

    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete participant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
