import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const formId = req.nextUrl.searchParams.get("formId");
  const admin = await isAuthenticatedAdmin();

  try {
    const db = sql();

    if (admin) {
      const data = formId
        ? await db`
            SELECT * FROM tournament_participants
            WHERE form_id = ${formId}::uuid
            ORDER BY created_at ASC
          `
        : await db`
            SELECT * FROM tournament_participants
            ORDER BY created_at ASC
          `;
      return NextResponse.json({ participants: data || [] });
    }

    const data = formId
      ? await db`
          SELECT id, form_id, registration_code, full_name, ingame_name,
                 custom_answers, payment_choice, payment_status, created_at
          FROM tournament_participants
          WHERE form_id = ${formId}::uuid
          ORDER BY created_at ASC
        `
      : await db`
          SELECT id, form_id, registration_code, full_name, ingame_name,
                 custom_answers, payment_choice, payment_status, created_at
          FROM tournament_participants
          ORDER BY created_at ASC
        `;
    return NextResponse.json({ participants: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch participants";
    return NextResponse.json({ error: message, participants: [] }, { status: 500 });
  }
}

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

    const db = sql();
    const countRows = await db`
      SELECT COUNT(*)::int AS c FROM tournament_participants WHERE form_id = ${formId}::uuid
    `;
    const count = (countRows[0] as { c: number })?.c || 0;
    const regCode = `EFN-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;
    const manualIpTag = `admin-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const email = body?.email ? String(body.email).trim() : null;
    const phone = body?.phone ? String(body.phone).trim() : null;
    const customAnswers = body?.custom_answers || {};
    const paymentStatus = body?.payment_status === "paid" ? "paid" : "unpaid";
    const paymentChoice = paymentStatus === "paid" ? "pay_now" : "pay_later";

    const rows = await db`
      INSERT INTO tournament_participants (
        form_id, registration_code, full_name, ingame_name, email, phone,
        custom_answers, payment_choice, payment_status, submitter_ip, added_by_admin
      ) VALUES (
        ${formId}::uuid,
        ${regCode},
        ${fullName},
        ${ingameName},
        ${email},
        ${phone},
        ${JSON.stringify(customAnswers)}::jsonb,
        ${paymentChoice},
        ${paymentStatus},
        ${manualIpTag},
        true
      )
      RETURNING *
    `;

    return NextResponse.json({ participant: rows[0] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to add player";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
