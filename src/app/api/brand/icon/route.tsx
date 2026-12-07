import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { DEFAULT_LOGO_DATA_URI } from "@/lib/default-logo";
import { getSupabasePublic } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sizeParam = Number(req.nextUrl.searchParams.get("size") || "192");
  const size = [32, 64, 128, 192, 512].includes(sizeParam) ? sizeParam : 192;

  let logoSrc = DEFAULT_LOGO_DATA_URI;
  try {
    const supabase = getSupabasePublic();
    const { data } = await supabase
      .from("site_settings")
      .select("logo_url")
      .eq("id", 1)
      .single();
    if (data?.logo_url) {
      logoSrc = data.logo_url;
    }
  } catch {
    // Fallback to default crest if DB not initialized yet
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#090A0F",
          borderRadius: Math.round(size * 0.18),
          overflow: "hidden",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt="eFootball Nepal"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );
}
