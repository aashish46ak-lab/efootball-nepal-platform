import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";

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
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.rpc("register_player_with_ip", {
      p_form_id: formId,
      p_full_name: fullName,
      p_ingame_name: ingameName,
      p_email: body?.email ? String(body.email).trim() : null,
      p_phone: body?.phone ? String(body.phone).trim() : null,
      p_custom_answers: body?.custom_answers || {},
      p_payment_choice: body?.payment_choice === "pay_now" ? "pay_now" : "pay_later",
      p_transaction_id: body?.transaction_id ? String(body.transaction_id).trim() : null,
      p_payment_screenshot_url: body?.payment_screenshot_url || null,
      p_submitter_ip: clientIp,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      registration_code: data?.registration_code,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Registration failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
