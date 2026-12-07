import { DEFAULT_LOGO_DATA_URI } from "./default-logo";
import { Participant, TournamentForm } from "./types";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function exportRosterAsPng(
  form: TournamentForm,
  participants: Participant[],
  logoUrl?: string | null,
  orgName = "eFootball Nepal"
) {
  const scale = 2; // High-DPI Retina export
  const width = 1120;
  const headerHeight = 190;
  const tableHeaderHeight = 48;
  const rowHeight = 46;
  const footerHeight = 48;
  const rowsCount = Math.max(participants.length, 1);
  const height = headerHeight + tableHeaderHeight + rowsCount * rowHeight + footerHeight + 36;

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = "#090A0F";
  ctx.fillRect(0, 0, width, height);

  // Outer Frame
  ctx.strokeStyle = "#222636";
  ctx.lineWidth = 2;
  roundRect(ctx, 16, 16, width - 32, height - 32, 16);
  ctx.stroke();

  // Top Brand Bar
  ctx.fillStyle = "#11131B";
  roundRect(ctx, 18, 18, width - 36, headerHeight - 10, 14);
  ctx.fill();

  // Draw Organization Logo (Uploaded or Default Crest)
  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage(logoUrl || DEFAULT_LOGO_DATA_URI);
  } catch {
    try {
      logoImg = await loadImage(DEFAULT_LOGO_DATA_URI);
    } catch {
      logoImg = null;
    }
  }

  if (logoImg) {
    ctx.save();
    roundRect(ctx, 44, 42, 74, 74, 14);
    ctx.clip();
    ctx.drawImage(logoImg, 44, 42, 74, 74);
    ctx.restore();
  }

  // Organization Name
  ctx.fillStyle = "#60A5FA";
  ctx.font = "700 14px Inter, system-ui, sans-serif";
  ctx.fillText(orgName.toUpperCase(), 134, 66);

  // Tournament Heading
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "800 28px Inter, system-ui, sans-serif";
  const safeTitle =
    form.title.length > 46 ? form.title.slice(0, 45) + "..." : form.title;
  ctx.fillText(safeTitle, 134, 102);

  // Subtitle / Meta
  const paidCount = participants.filter((p) => p.payment_status === "paid").length;
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 13px Inter, system-ui, sans-serif";
  ctx.fillText(
    `OFFICIAL PARTICIPANT ROSTER  •  TOTAL PLAYERS: ${participants.length}  •  PAID: ${paidCount}  •  STATUS: ${form.status.toUpperCase()}`,
    44,
    152
  );

  // Table Container Coordinates
  const tableX = 36;
  const tableY = headerHeight + 20;
  const tableW = width - 72;

  // Table Header Background
  ctx.fillStyle = "#181B26";
  roundRect(ctx, tableX, tableY, tableW, tableHeaderHeight, 8);
  ctx.fill();

  const customCols = form.custom_fields.slice(0, 2);
  const colSN = tableX + 20;
  const colName = tableX + 86;
  const colIngame = tableX + 340;
  const colCustom1 = tableX + 580;
  const colCustom2 = tableX + 730;
  const colStatus = tableX + tableW - 140;

  ctx.fillStyle = "#94A3B8";
  ctx.font = "700 12px Inter, system-ui, sans-serif";
  ctx.fillText("S.N.", colSN, tableY + 29);
  ctx.fillText("PLAYER NAME", colName, tableY + 29);
  ctx.fillText("INGAME NAME", colIngame, tableY + 29);
  if (customCols[0]) {
    ctx.fillText(customCols[0].label.toUpperCase().slice(0, 16), colCustom1, tableY + 29);
  }
  if (customCols[1]) {
    ctx.fillText(customCols[1].label.toUpperCase().slice(0, 16), colCustom2, tableY + 29);
  }
  ctx.fillText("PAYMENT STATUS", colStatus, tableY + 29);

  // Table Rows
  if (participants.length === 0) {
    ctx.fillStyle = "#64748B";
    ctx.font = "500 14px Inter, system-ui, sans-serif";
    ctx.fillText("No players registered yet.", tableX + 24, tableY + tableHeaderHeight + 30);
  } else {
    participants.forEach((p, idx) => {
      const y = tableY + tableHeaderHeight + idx * rowHeight;

      if (idx % 2 === 1) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
        ctx.fillRect(tableX, y, tableW, rowHeight);
      }

      // Row divider
      ctx.strokeStyle = "#1E2230";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tableX, y + rowHeight);
      ctx.lineTo(tableX + tableW, y + rowHeight);
      ctx.stroke();

      // S.N.
      ctx.fillStyle = "#94A3B8";
      ctx.font = "600 13px monospace";
      ctx.fillText(String(idx + 1).padStart(2, "0"), colSN, y + 28);

      // Name
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "600 14px Inter, system-ui, sans-serif";
      ctx.fillText((p.full_name || "—").slice(0, 26), colName, y + 28);

      // Ingame Name
      ctx.fillStyle = "#93C5FD";
      ctx.font = "600 14px monospace";
      ctx.fillText((p.ingame_name || "—").slice(0, 22), colIngame, y + 28);

      // Custom Columns
      if (customCols[0]) {
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "500 13px Inter, system-ui, sans-serif";
        const val = String(p.custom_answers?.[customCols[0].id] || "—");
        ctx.fillText(val.slice(0, 16), colCustom1, y + 28);
      }
      if (customCols[1]) {
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "500 13px Inter, system-ui, sans-serif";
        const val = String(p.custom_answers?.[customCols[1].id] || "—");
        ctx.fillText(val.slice(0, 16), colCustom2, y + 28);
      }

      // Payment Badge (Green PAID / Red UNPAID)
      const isPaid = p.payment_status === "paid";
      ctx.fillStyle = isPaid ? "rgba(16, 185, 129, 0.16)" : "rgba(239, 68, 68, 0.16)";
      roundRect(ctx, colStatus, y + 11, 96, 24, 12);
      ctx.fill();

      ctx.strokeStyle = isPaid ? "rgba(16, 185, 129, 0.45)" : "rgba(239, 68, 68, 0.45)";
      ctx.lineWidth = 1;
      roundRect(ctx, colStatus, y + 11, 96, 24, 12);
      ctx.stroke();

      ctx.fillStyle = isPaid ? "#34D399" : "#F87171";
      ctx.font = "700 11px Inter, system-ui, sans-serif";
      ctx.fillText(isPaid ? "● PAID" : "● UNPAID", colStatus + 16, y + 27);
    });
  }

  // Footer
  ctx.fillStyle = "#475569";
  ctx.font = "500 11px Inter, system-ui, sans-serif";
  ctx.fillText(
    `Generated by ${orgName} Tournament System  •  ${new Date().toLocaleDateString()}`,
    36,
    height - 28
  );

  // Download PNG
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.download = `${form.slug || "tournament"}-participants.png`;
  link.href = dataUrl;
  link.click();
}
