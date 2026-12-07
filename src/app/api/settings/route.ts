import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function GET() {
  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json({
      settings: {
        id: 1,
        org_name: 'eFootball NEPAL',
        established_year: '2020',
        logo_url: null,
        socials: [],
      },
    });
  }

  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    settings: data || {
      id: 1,
      org_name: 'eFootball NEPAL',
      established_year: '2020',
      logo_url: null,
      socials: [],
    },
  });
}

async function handleSave(req: NextRequest) {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Missing Supabase environment variables in Vercel.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const payload = {
      id: 1,
      org_name: body.org_name ?? body.orgName ?? 'eFootball NEPAL',
      established_year: body.established_year ?? body.establishedYear ?? '2020',
      logo_url: body.logo_url !== undefined ? body.logo_url : body.logoUrl ?? null,
      socials: Array.isArray(body.socials) ? body.socials : [],
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('site_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ settings: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save settings';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return handleSave(req);
}

export async function PUT(req: NextRequest) {
  return handleSave(req);
}
