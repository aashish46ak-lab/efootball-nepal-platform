import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = sql();
    const rows = await db`
      SELECT id, org_name, logo_url, social_links
      FROM site_settings
      WHERE id = 1
      LIMIT 1
    `;

    if (!rows.length) {
      return NextResponse.json({
        settings: {
          id: 1,
          org_name: "eFootball Nepal",
          logo_url: null,
          social_links: [],
        },
      });
    }

    const row = rows[0] as {
      id: number;
      org_name: string;
      logo_url: string | null;
      social_links: unknown;
    };

    return NextResponse.json({
      settings: {
        id: row.id,
        org_name: row.org_name,
        logo_url: row.logo_url,
        social_links: Array.isArray(row.social_links) ? row.social_links : [],
      },
    });
  } catch {
    return NextResponse.json({
      settings: {
        id: 1,
        org_name: "eFootball Nepal",
        logo_url: null,
        social_links: [],
      },
    });
  }
}

async function saveSettings(req: NextRequest) {
  const admin = await isAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const db = sql();

    const current = await db`
      SELECT org_name, logo_url, social_links FROM site_settings WHERE id = 1 LIMIT 1
    `;
    const cur = (current[0] || {
      org_name: "eFootball Nepal",
      logo_url: null,
      social_links: [],
    }) as {
      org_name: string;
      logo_url: string | null;
      social_links: unknown;
    };

    const orgName =
      body.org_name !== undefined
        ? String(body.org_name).trim() || "eFootball Nepal"
        : cur.org_name;
    const logoUrl =
      body.logo_url !== undefined ? body.logo_url || null : cur.logo_url;
    const socialLinks =
      body.social_links !== undefined
        ? Array.isArray(body.social_links)
          ? body.social_links
          : []
        : Array.isArray(cur.social_links)
          ? cur.social_links
          : [];

    const rows = await db`
      INSERT INTO site_settings (id, org_name, logo_url, social_links, updated_at)
      VALUES (1, ${orgName}, ${logoUrl}, ${JSON.stringify(socialLinks)}::jsonb, now())
      ON CONFLICT (id) DO UPDATE SET
        org_name = EXCLUDED.org_name,
        logo_url = EXCLUDED.logo_url,
        social_links = EXCLUDED.social_links,
        updated_at = now()
      RETURNING id, org_name, logo_url, social_links
    `;

    const row = rows[0] as {
      id: number;
      org_name: string;
      logo_url: string | null;
      social_links: unknown;
    };

    return NextResponse.json({
      settings: {
        id: row.id,
        org_name: row.org_name,
        logo_url: row.logo_url,
        social_links: Array.isArray(row.social_links) ? row.social_links : [],
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save settings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return saveSettings(req);
}

export async function POST(req: NextRequest) {
  return saveSettings(req);
}
