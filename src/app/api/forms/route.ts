import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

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
    const db = sql();
    const admin = await isAuthenticatedAdmin();

    const forms = admin
      ? await db`SELECT * FROM tournament_forms ORDER BY created_at DESC`
      : await db`
          SELECT * FROM tournament_forms
          WHERE status = 'active'
          ORDER BY created_at DESC
        `;

    return NextResponse.json({ forms: forms || [] });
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

    const db = sql();
    const slug = slugify(title);
    const description = body?.description ? String(body.description).trim() : null;
    const bannerUrl = body?.banner_url || null;
    const qrCodeUrl = body?.qr_code_url || null;
    const registrationFee = Number(body?.registration_fee || 0);
    const maxSlots = body?.max_slots ? Number(body.max_slots) : null;
    const coreFields = body?.core_fields || {
      name: true,
      ingame_name: true,
      payment_status: true,
      email: false,
      phone: false,
    };
    const customFields = Array.isArray(body?.custom_fields) ? body.custom_fields : [];

    const rows = await db`
      INSERT INTO tournament_forms (
        title, slug, description, banner_url, qr_code_url,
        registration_fee, max_slots, status, core_fields, custom_fields
      ) VALUES (
        ${title},
        ${slug},
        ${description},
        ${bannerUrl},
        ${qrCodeUrl},
        ${registrationFee},
        ${maxSlots},
        'active',
        ${JSON.stringify(coreFields)}::jsonb,
        ${JSON.stringify(customFields)}::jsonb
      )
      RETURNING *
    `;

    return NextResponse.json({ form: rows[0] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create form";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
