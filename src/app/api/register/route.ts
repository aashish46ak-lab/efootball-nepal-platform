import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

function extractClientIp(req: NextRequest): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const formId = String(body?.form_id || "").trim();
    const fullName = String(body?.full_name || "").trim();
    const ingameName = String(body?.ingame_name || "").trim();

    if (!formId || !fullName || !ingameName) {
      return NextResponse.json(
        { error: "Name and Ingame Name are required." },
        { status: 400 }
      );
    }

    const clientIp = extractClientIp(req);
    const db = sql();

    const email = body?.email ? String(body.email).trim() : null;
    const phone = body?.phone ? String(body.phone).trim() : null;
    const customAnswers = body?.custom_answers || {};
    const paymentChoice = body?.payment_choice === "pay_now" ? "pay_now" : "pay_later";
    const transactionId = body?.transaction_id ? String(body.transaction_id).trim() : null;
    const paymentScreenshotUrl = body?.payment_screenshot_url || null;

    const rows = await db`
      SELECT public.register_player_with_ip(
        ${formId}::uuid,
        ${fullName},
        ${ingameName},
        ${email},
        ${phone},
        ${JSON.stringify(customAnswers)}::jsonb,
        ${paymentChoice},
        ${transactionId},
        ${paymentScreenshotUrl},
        ${clientIp}
      ) AS result
    `;

    const result = (rows[0] as { result: { id: string; registration_code: string } })?.result;

    return NextResponse.json({
      success: true,
      registration_code: result?.registration_code,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Registration failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
