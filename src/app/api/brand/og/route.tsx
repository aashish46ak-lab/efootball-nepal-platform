import { ImageResponse } from "next/og";
import { DEFAULT_LOGO_DATA_URI } from "@/lib/default-logo";
import { getSupabasePublic } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let logoSrc = DEFAULT_LOGO_DATA_URI;
  let orgName = "eFootball Nepal";

  try {
    const supabase = getSupabasePublic();
    const { data } = await supabase
      .from("site_settings")
      .select("org_name, logo_url")
      .eq("id", 1)
      .single();
    if (data?.logo_url) logoSrc = data.logo_url;
    if (data?.org_name) orgName = data.org_name;
  } catch {
    // Fallback
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #090A0F 0%, #11131B 60%, #0D1E3A 100%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
          border: "2px solid #222636",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={orgName}
          style={{
            width: "210px",
            height: "210px",
            borderRadius: "36px",
            objectFit: "cover",
            marginBottom: "28px",
            border: "3px solid #2563EB",
          }}
        />
        <div
          style={{
            fontSize: "54px",
            fontWeight: 800,
            letterSpacing: "-0.02em",
            marginBottom: "12px",
          }}
        >
          {orgName}
        </div>
        <div
          style={{
            fontSize: "24px",
            color: "#93C5FD",
            fontWeight: 600,
          }}
        >
          Official Esports Tournament Registration & Live Roster Portal
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
