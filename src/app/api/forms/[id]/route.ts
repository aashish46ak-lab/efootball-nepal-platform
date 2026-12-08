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
    const db = sql();

    const title = body.title !== undefined ? String(body.title).trim() : null;
    const description =
      body.description !== undefined
        ? body.description
          ? String(body.description).trim()
          : null
        : undefined;
    const bannerUrl = body.banner_url !== undefined ? body.banner_url || null : undefined;
    const qrCodeUrl = body.qr_code_url !== undefined ? body.qr_code_url || null : undefined;
    const registrationFee =
      body.registration_fee !== undefined ? Number(body.registration_fee || 0) : undefined;
    const maxSlots =
      body.max_slots !== undefined
        ? body.max_slots
          ? Number(body.max_slots)
          : null
        : undefined;
    const status =
      body.status !== undefined && ["active", "ended"].includes(body.status)
        ? body.status
        : undefined;
    const coreFields = body.core_fields !== undefined ? body.core_fields : undefined;
    const customFields = body.custom_fields !== undefined ? body.custom_fields : undefined;

    const rows = await db`
      UPDATE tournament_forms SET
        title = COALESCE(${title}, title),
        description = CASE WHEN ${description !== undefined} THEN ${description ?? null} ELSE description END,
        banner_url = CASE WHEN ${bannerUrl !== undefined} THEN ${bannerUrl ?? null} ELSE banner_url END,
        qr_code_url = CASE WHEN ${qrCodeUrl !== undefined} THEN ${qrCodeUrl ?? null} ELSE qr_code_url END,
        registration_fee = COALESCE(${registrationFee ?? null}, registration_fee),
        max_slots = CASE WHEN ${maxSlots !== undefined} THEN ${maxSlots} ELSE max_slots END,
        status = COALESCE(${status ?? null}, status),
        core_fields = CASE WHEN ${coreFields !== undefined} THEN ${JSON.stringify(coreFields)}::jsonb ELSE core_fields END,
        custom_fields = CASE WHEN ${customFields !== undefined} THEN ${JSON.stringify(customFields)}::jsonb ELSE custom_fields END,
        updated_at = now()
      WHERE id = ${id}::uuid
      RETURNING *
    `;

    if (!rows.length) {
      return NextResponse.json({ error: "Form not found" }, { status: 404 });
    }

    return NextResponse.json({ form: rows[0] });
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
    const db = sql();
    await db`DELETE FROM tournament_forms WHERE id = ${id}::uuid`;
    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete form";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
