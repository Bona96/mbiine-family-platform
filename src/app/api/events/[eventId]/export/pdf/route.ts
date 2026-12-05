import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatUgx, getEventExportPayload } from "@/lib/event-export";

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params;
  const data = await getEventExportPayload(eventId);

  if (!data) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 40;
  const CONTENT_W = PAGE_W - MARGIN * 2;

  const colors = {
    darkBg: rgb(0.03, 0.08, 0.11),
    cyan: rgb(0.02, 0.71, 0.83),
    gold: rgb(0.85, 0.62, 0.04),
    slate900: rgb(0.06, 0.09, 0.16),
    slate700: rgb(0.2, 0.25, 0.33),
    slate500: rgb(0.4, 0.45, 0.52),
    slate100: rgb(0.95, 0.97, 0.99),
    cyanTint: rgb(0.91, 0.98, 0.99),
    border: rgb(0.84, 0.88, 0.92),
    emerald: rgb(0.06, 0.48, 0.32),
    amber: rgb(0.7, 0.42, 0.04),
    white: rgb(1, 1, 1),
  };

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = PAGE_H - 44;

  const addNewPage = () => {
    page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = PAGE_H - 48;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < 54) {
      addNewPage();
    }
  };

  const drawSectionHeader = (title: string, subtitle?: string) => {
    ensureSpace(34);
    page.drawRectangle({
      x: MARGIN,
      y: y - 20,
      width: CONTENT_W,
      height: 22,
      color: colors.darkBg,
    });
    page.drawText(title, {
      x: MARGIN + 10,
      y: y - 13,
      size: 9.5,
      font: fontBold,
      color: colors.cyan,
    });
    if (subtitle) {
      const subWidth = fontRegular.widthOfTextAtSize(subtitle, 8.5);
      page.drawText(subtitle, {
        x: PAGE_W - MARGIN - 10 - subWidth,
        y: y - 13,
        size: 8.5,
        font: fontRegular,
        color: colors.white,
      });
    }
    y -= 30;
  };

  // =========================================================================
  // TOP BANNER & EVENT METADATA
  // =========================================================================
  page.drawRectangle({
    x: MARGIN,
    y: y - 62,
    width: CONTENT_W,
    height: 74,
    color: colors.darkBg,
  });
  page.drawText("MBIINE FAMILY PORTAL — DETAILED EVENT, BUDGET & GUEST REPORT", {
    x: MARGIN + 14,
    y: y - 10,
    size: 8.5,
    font: fontBold,
    color: colors.cyan,
  });
  page.drawText(data.title, {
    x: MARGIN + 14,
    y: y - 32,
    size: 16,
    font: fontBold,
    color: colors.white,
  });
  page.drawText(
    `Date: ${data.dateLabel}   •   Venue: ${data.locationLabel}   •   Generated: ${data.exportedAtLabel}`,
    {
      x: MARGIN + 14,
      y: y - 50,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.82, 0.88, 0.93),
    }
  );
  y -= 78;

  if (data.description) {
    const descLines = wrapText(data.description, fontRegular, 9, CONTENT_W);
    for (const line of descLines) {
      ensureSpace(14);
      page.drawText(line, {
        x: MARGIN,
        y,
        size: 9,
        font: fontRegular,
        color: colors.slate700,
      });
      y -= 13;
    }
    y -= 6;
  }

  // 4 Financial & Attendance KPI Cards
  ensureSpace(58);
  const cardGap = 8;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cards = [
    {
      label: "TOTAL BUDGET",
      value: formatUgx(data.totalBudgetUgx, data.currency),
      color: colors.slate900,
    },
    {
      label: "CONFIRMED",
      value: formatUgx(data.totalConfirmedUgx, data.currency),
      color: colors.emerald,
    },
    {
      label: "CONFIRMED + PLEDGED",
      value: formatUgx(data.totalPledgedOrConfirmedUgx, data.currency),
      color: colors.amber,
    },
    {
      label: "GOING HEADCOUNT",
      value: `${data.goingHeadcount} (${data.goingEntriesCount} entries)`,
      color: colors.slate900,
    },
  ];

  cards.forEach((card, i) => {
    const cx = MARGIN + i * (cardW + cardGap);
    page.drawRectangle({
      x: cx,
      y: y - 42,
      width: cardW,
      height: 44,
      color: colors.slate100,
      borderColor: colors.border,
      borderWidth: 0.75,
    });
    page.drawText(card.label, {
      x: cx + 8,
      y: y - 13,
      size: 7.2,
      font: fontBold,
      color: colors.slate500,
    });
    page.drawText(card.value, {
      x: cx + 8,
      y: y - 30,
      size: 9.2,
      font: fontBold,
      color: card.color,
    });
  });
  y -= 56;

  // =========================================================================
  // SECTION 1: DETAILED BUDGET BREAKDOWN (CATEGORIES + SUBITEMS)
  // =========================================================================
  drawSectionHeader(
    "1. BUDGET BREAKDOWN BY CATEGORY & SUBITEMS",
    `${data.categories.length} Categories`
  );

  for (const cat of data.categories) {
    ensureSpace(36);

    // Category Band
    page.drawRectangle({
      x: MARGIN,
      y: y - 18,
      width: CONTENT_W,
      height: 20,
      color: colors.cyanTint,
      borderColor: colors.border,
      borderWidth: 0.5,
    });
    page.drawText(cat.name, {
      x: MARGIN + 8,
      y: y - 12,
      size: 10,
      font: fontBold,
      color: colors.slate900,
    });

    const catAmtStr = formatUgx(cat.allocatedAmount, data.currency);
    const catAmtW = fontBold.widthOfTextAtSize(catAmtStr, 10);
    page.drawText(catAmtStr, {
      x: PAGE_W - MARGIN - 8 - catAmtW,
      y: y - 12,
      size: 10,
      font: fontBold,
      color: colors.slate900,
    });
    y -= 24;

    if (cat.notes) {
      const noteLines = wrapText(`Note: ${cat.notes}`, fontItalic, 8.2, CONTENT_W - 16);
      for (const nl of noteLines) {
        ensureSpace(13);
        page.drawText(nl, {
          x: MARGIN + 10,
          y,
          size: 8.2,
          font: fontItalic,
          color: colors.slate500,
        });
        y -= 12;
      }
    }

    if (cat.items.length === 0) {
      ensureSpace(15);
      page.drawText("• Category lump sum allocation (no separate subitems listed)", {
        x: MARGIN + 14,
        y,
        size: 8.8,
        font: fontItalic,
        color: colors.slate500,
      });
      y -= 15;
    } else {
      for (const item of cat.items) {
        ensureSpace(15);
        const qtySuffix = item.quantityNote ? ` — ${item.quantityNote}` : "";
        const leftText = `• ${item.name}${qtySuffix}`;
        const rightText = item.isPriceTbd
          ? "Price TBD"
          : item.isBundledInCategory
            ? "Bundled in category"
            : formatUgx(item.estimatedAmount, data.currency);

        page.drawText(leftText, {
          x: MARGIN + 14,
          y,
          size: 8.8,
          font: fontRegular,
          color: colors.slate700,
        });

        const rightW = fontRegular.widthOfTextAtSize(rightText, 8.8);
        page.drawText(rightText, {
          x: PAGE_W - MARGIN - 10 - rightW,
          y,
          size: 8.8,
          font: item.isPriceTbd || item.isBundledInCategory ? fontItalic : fontRegular,
          color: colors.slate700,
        });
        y -= 14;
      }
    }
    y -= 6;
  }

  // Budget Totals Bar
  ensureSpace(44);
  page.drawRectangle({
    x: MARGIN,
    y: y - 34,
    width: CONTENT_W,
    height: 36,
    color: colors.slate100,
    borderColor: colors.border,
    borderWidth: 0.75,
  });
  page.drawText(`TOTAL TENTATIVE BUDGET: ${formatUgx(data.totalBudgetUgx, data.currency)}`, {
    x: MARGIN + 10,
    y: y - 13,
    size: 10,
    font: fontBold,
    color: colors.slate900,
  });
  page.drawText(
    `Confirmed: ${formatUgx(data.totalConfirmedUgx, data.currency)}  |  Pledged: ${formatUgx(data.totalPledgedUgx, data.currency)}  |  Remaining Gap: ${formatUgx(data.fundingGapUgx, data.currency)}`,
    {
      x: MARGIN + 10,
      y: y - 27,
      size: 8.5,
      font: fontRegular,
      color: colors.slate700,
    }
  );
  y -= 48;

  // =========================================================================
  // SECTION 2: REGISTERED EVENT GUEST LIST
  // =========================================================================
  drawSectionHeader(
    "2. REGISTERED EVENT GUEST LIST",
    `${data.goingEntriesCount} Going • ${data.goingHeadcount} Total Headcount`
  );

  if (data.guests.length === 0) {
    ensureSpace(18);
    page.drawText("No guests have registered for this event yet.", {
      x: MARGIN + 8,
      y,
      size: 9,
      font: fontItalic,
      color: colors.slate500,
    });
    y -= 20;
  } else {
    // Table Header
    ensureSpace(20);
    page.drawRectangle({
      x: MARGIN,
      y: y - 15,
      width: CONTENT_W,
      height: 17,
      color: colors.slate100,
    });
    page.drawText("#", { x: MARGIN + 6, y: y - 10, size: 8, font: fontBold, color: colors.slate700 });
    page.drawText("Guest / Household Entry", { x: MARGIN + 26, y: y - 10, size: 8, font: fontBold, color: colors.slate700 });
    page.drawText("Status", { x: MARGIN + 335, y: y - 10, size: 8, font: fontBold, color: colors.slate700 });
    page.drawText("Party Size", { x: MARGIN + 395, y: y - 10, size: 8, font: fontBold, color: colors.slate700 });
    page.drawText("Contact", { x: MARGIN + 455, y: y - 10, size: 8, font: fontBold, color: colors.slate700 });
    y -= 20;

    for (const g of data.guests) {
      const noteSuffix = g.companionNote
        ? g.companionNote.startsWith("+")
          ? ` ${g.companionNote}`
          : ` (${g.companionNote})`
        : g.accompanyingCount > 0
          ? ` + ${g.accompanyingCount}`
          : "";
      const entryLabel = `${g.guestName}${noteSuffix}`;
      const wrappedEntry = wrapText(entryLabel, fontRegular, 8.8, 300);
      const rowHeight = Math.max(16, wrappedEntry.length * 12 + 4);

      ensureSpace(rowHeight);

      page.drawText(String(g.index), {
        x: MARGIN + 6,
        y,
        size: 8.8,
        font: fontBold,
        color: colors.slate700,
      });

      wrappedEntry.forEach((line, idx) => {
        page.drawText(line, {
          x: MARGIN + 26,
          y: y - idx * 12,
          size: 8.8,
          font: idx === 0 ? fontBold : fontRegular,
          color: colors.slate900,
        });
      });

      page.drawText(g.status, {
        x: MARGIN + 335,
        y,
        size: 8.2,
        font: fontBold,
        color: g.status === "GOING" ? colors.emerald : colors.slate500,
      });

      page.drawText(
        g.status === "GOING" ? `${g.partyHeadcount}` : "0",
        {
          x: MARGIN + 412,
          y,
          size: 8.8,
          font: fontRegular,
          color: colors.slate700,
        }
      );

      page.drawText(g.phoneWhatsapp || "—", {
        x: MARGIN + 455,
        y,
        size: 8.2,
        font: fontRegular,
        color: colors.slate500,
      });

      y -= rowHeight;
    }
    y -= 8;
  }

  // =========================================================================
  // SECTION 3: CONTRIBUTIONS & PLEDGES LEDGER
  // =========================================================================
  if (data.contributions.length > 0) {
    drawSectionHeader(
      "3. CONTRIBUTIONS & PLEDGES",
      `${data.contributions.length} Records`
    );

    for (const c of data.contributions) {
      ensureSpace(16);
      const methodPart = [c.paymentMethod, c.referenceCode]
        .filter(Boolean)
        .join(" • ");
      const leftLabel = `${c.index}. ${c.contributorName}${methodPart ? ` (${methodPart})` : ""}`;
      const rightLabel = `${c.status} — ${formatUgx(c.amount, c.currency)}`;

      page.drawText(leftLabel, {
        x: MARGIN + 8,
        y,
        size: 8.8,
        font: fontRegular,
        color: colors.slate900,
      });
      const rW = fontBold.widthOfTextAtSize(rightLabel, 8.8);
      page.drawText(rightLabel, {
        x: PAGE_W - MARGIN - 8 - rW,
        y,
        size: 8.8,
        font: fontBold,
        color: c.status === "CONFIRMED" ? colors.emerald : colors.amber,
      });
      y -= 15;
    }
    y -= 6;
  }

  // Footer Note Banner
  ensureSpace(32);
  page.drawText(`Note: ${data.footerNote}`, {
    x: MARGIN,
    y,
    size: 8.5,
    font: fontItalic,
    color: colors.slate500,
  });

  // Page numbers across all pages
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    const pageLabel = `Mbiine Family Portal  •  Page ${idx + 1} of ${totalPages}`;
    const w = fontRegular.widthOfTextAtSize(pageLabel, 8);
    p.drawText(pageLabel, {
      x: (PAGE_W - w) / 2,
      y: 22,
      size: 8,
      font: fontRegular,
      color: colors.slate500,
    });
  });

  const pdfBytes = await pdfDoc.save();
  const safeSlug =
    data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "event";

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeSlug}-detailed-report.pdf"`,
    },
  });
}