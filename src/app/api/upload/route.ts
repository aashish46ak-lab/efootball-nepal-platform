import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const folder = String(formData.get("folder") || "uploads");

    if (!file) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const adminOnlyFolders = ["brand", "banners", "qr"];
    if (adminOnlyFolders.includes(folder)) {
      const admin = await isAuthenticatedAdmin();
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    if (file.size > 6 * 1024 * 1024) {
      return NextResponse.json({ error: "File must be smaller than 6MB." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Auto-create storage bucket if not created yet
    const { data: bucket } = await supabase.storage.getBucket("efootball-assets");
    if (!bucket) {
      await supabase.storage.createBucket("efootball-assets", { public: true });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("efootball-assets")
      .upload(filePath, buffer, {
        contentType: file.type || "image/png",
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage
      .from("efootball-assets")
      .getPublicUrl(filePath);

    return NextResponse.json({ url: publicUrlData.publicUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "File upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
