import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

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
    const db = sql();

    const rows = await db`
      UPDATE tournament_participants
      SET payment_status = ${paymentStatus}
      WHERE id = ${id}::uuid
      RETURNING *
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "Participant not found" }, { status: 404 });
    }

    return NextResponse.json({ participant: rows[0] });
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
    const db = sql();
    await db`DELETE FROM tournament_participants WHERE id = ${id}::uuid`;
    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete participant";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
