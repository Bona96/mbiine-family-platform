import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getEventExportPayload } from "@/lib/event-export";

export async function GET(
  _req: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params;
  const data = await getEventExportPayload(eventId);

  if (!data) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const wb = XLSX.utils.book_new();

  // =========================================================================
  // SHEET 1: Event & Budget Summary
  // =========================================================================
  const summaryRows: (string | number)[][] = [
    ["MBIINE FAMILY PORTAL — COMPREHENSIVE EVENT & BUDGET REPORT"],
    ["Generated On", data.exportedAtLabel],
    [],
    ["EVENT DETAILS", ""],
    ["Event Title", data.title],
    ["Description", data.description || "—"],
    ["Event Date", data.dateLabel],
    ["Venue / Location", data.locationLabel],
    ["Currency", data.currency],
    [],
    ["ATTENDANCE & RSVP SUMMARY", ""],
    ["Going (Primary Entries)", data.goingEntriesCount],
    ["Confirmed Total Headcount (Primary + Guests)", data.goingHeadcount],
    ["Maybe Entries", data.maybeEntriesCount],
    ["Not Going Entries", data.notGoingEntriesCount],
    [],
    ["FINANCIAL OVERVIEW", `Amount (${data.currency})`, "% of Budget"],
    ["Computed Category Sum", data.computedCategoryTotal, ""],
    [
      "Target Budget (Active)",
      data.totalBudgetUgx,
      100,
    ],
    [
      "Confirmed Contributions",
      data.totalConfirmedUgx,
      data.totalBudgetUgx > 0
        ? Number(((data.totalConfirmedUgx / data.totalBudgetUgx) * 100).toFixed(1))
        : 0,
    ],
    [
      "Pledged (Awaiting Confirmation)",
      data.totalPledgedUgx,
      data.totalBudgetUgx > 0
        ? Number(((data.totalPledgedUgx / data.totalBudgetUgx) * 100).toFixed(1))
        : 0,
    ],
    [
      "Total Confirmed + Pledged",
      data.totalPledgedOrConfirmedUgx,
      data.totalBudgetUgx > 0
        ? Number(
            ((data.totalPledgedOrConfirmedUgx / data.totalBudgetUgx) * 100).toFixed(1)
          )
        : 0,
    ],
    [
      "Remaining Funding Gap (vs. Confirmed)",
      data.fundingGapUgx,
      data.totalBudgetUgx > 0
        ? Number(((data.fundingGapUgx / data.totalBudgetUgx) * 100).toFixed(1))
        : 0,
    ],
    [],
    [
      "Budget Category",
      "Subitems Count",
      `Allocated Budget (${data.currency})`,
      "% of Total",
      "Category Notes",
    ],
    ...data.categories.map((cat) => [
      cat.name,
      cat.items.length,
      cat.allocatedAmount,
      data.totalBudgetUgx > 0
        ? Number(((cat.allocatedAmount / data.totalBudgetUgx) * 100).toFixed(1))
        : 0,
      cat.notes || "—",
    ]),
    [],
    ["TOTAL ALLOCATED BUDGET", "", data.totalBudgetUgx, 100, ""],
    [],
    ["Organizer Note", data.footerNote],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary["!cols"] = [
    { wch: 38 },
    { wch: 24 },
    { wch: 24 },
    { wch: 14 },
    { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, "Event & Budget Summary");

  // =========================================================================
  // SHEET 2: Detailed Budget Breakdown (Categories + Subitems)
  // =========================================================================
  const detailedBudgetRows: (string | number)[][] = [
    [`${data.title.toUpperCase()} — DETAILED CATEGORY & SUBITEM BREAKDOWN`],
    [`Date: ${data.dateLabel} | Venue: ${data.locationLabel}`],
    [],
    [
      "Row Type",
      "Category",
      "Subitem / Line Description",
      "Quantity / Unit Note",
      "Pricing Status",
      `Subitem Estimate (${data.currency})`,
      `Category Allocation (${data.currency})`,
      "Notes",
    ],
  ];

  for (const cat of data.categories) {
    // Category Header Row
    detailedBudgetRows.push([
      "CATEGORY",
      cat.name,
      `[${cat.items.length} subitem${cat.items.length === 1 ? "" : "s"}]`,
      "",
      cat.items.length === 0 ? "Lump Sum" : "Category Header",
      "",
      cat.allocatedAmount,
      cat.notes || "",
    ]);

    if (cat.items.length === 0) {
      detailedBudgetRows.push([
        "SUBITEM",
        cat.name,
        "(No individual subitems listed — category lump sum)",
        "—",
        "Category Lump Sum",
        cat.allocatedAmount,
        "",
        "",
      ]);
    } else {
      for (const item of cat.items) {
        const pricingStatus = item.isPriceTbd
          ? "Price TBD"
          : item.isBundledInCategory
            ? "Bundled in Category"
            : "Itemized";
        detailedBudgetRows.push([
          "SUBITEM",
          cat.name,
          `  • ${item.name}`,
          item.quantityNote || "—",
          pricingStatus,
          item.isPriceTbd || item.isBundledInCategory ? 0 : item.estimatedAmount,
          "",
          item.isBundledInCategory
            ? "Included inside parent category allocation"
            : item.isPriceTbd
              ? "To be determined"
              : "",
        ]);
      }
    }

    detailedBudgetRows.push([]);
  }

  detailedBudgetRows.push([
    "GRAND TOTAL",
    "",
    "",
    "",
    "",
    "",
    data.totalBudgetUgx,
    "",
  ]);

  const wsDetailed = XLSX.utils.aoa_to_sheet(detailedBudgetRows);
  wsDetailed["!cols"] = [
    { wch: 14 },
    { wch: 26 },
    { wch: 36 },
    { wch: 20 },
    { wch: 20 },
    { wch: 22 },
    { wch: 24 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetailed, "Detailed Budget Items");

  // =========================================================================
  // SHEET 3: Guest List
  // =========================================================================
  const guestRows: (string | number)[][] = [
    [`${data.title.toUpperCase()} — EVENT GUEST LIST`],
    [
      `Date: ${data.dateLabel} | Venue: ${data.locationLabel} | Going Entries: ${data.goingEntriesCount} | Estimated Total Headcount: ${data.goingHeadcount}`,
    ],
    [],
    [
      "#",
      "Lead Guest / Member Name",
      "Nickname",
      "RSVP Status",
      "Companion / Household Note",
      "Extra Guests",
      "Total Party Headcount",
      "WhatsApp Contact",
      "Registered / Updated",
    ],
    ...(data.guests.length > 0
      ? data.guests.map((g) => [
          g.index,
          g.guestName,
          g.nickname || "—",
          g.status,
          g.companionNote || "—",
          g.accompanyingCount,
          g.partyHeadcount,
          g.phoneWhatsapp || "—",
          g.updatedAtLabel,
        ])
      : [["", "No guests registered yet.", "", "", "", 0, 0, "", ""]]),
    [],
    [
      "",
      "TOTALS (GOING)",
      "",
      `${data.goingEntriesCount} Going`,
      "",
      data.guests
        .filter((g) => g.status === "GOING")
        .reduce((s, g) => s + g.accompanyingCount, 0),
      data.goingHeadcount,
      "",
      "",
    ],
  ];

  const wsGuests = XLSX.utils.aoa_to_sheet(guestRows);
  wsGuests["!cols"] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 16 },
    { wch: 14 },
    { wch: 34 },
    { wch: 14 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsGuests, "Guest List");

  // =========================================================================
  // SHEET 4: Contributions Ledger
  // =========================================================================
  const contributionRows: (string | number)[][] = [
    [`${data.title.toUpperCase()} — CONTRIBUTIONS & PLEDGES`],
    [],
    [
      "#",
      "Contributor",
      "WhatsApp Contact",
      "Status",
      `Amount (${data.currency})`,
      "Payment Method",
      "Reference Code",
      "Note",
      "Date Recorded",
    ],
    ...(data.contributions.length > 0
      ? data.contributions.map((c) => [
          c.index,
          c.contributorName,
          c.phoneWhatsapp || "—",
          c.status,
          c.amount,
          c.paymentMethod || "—",
          c.referenceCode || "—",
          c.note || "—",
          c.createdAtLabel,
        ])
      : [["", "No contributions recorded yet.", "", "", 0, "", "", "", ""]]),
    [],
    ["", "TOTAL CONFIRMED", "", "CONFIRMED", data.totalConfirmedUgx, "", "", "", ""],
    ["", "TOTAL PLEDGED", "", "PLEDGED", data.totalPledgedUgx, "", "", "", ""],
    [
      "",
      "TOTAL CONFIRMED + PLEDGED",
      "",
      "",
      data.totalPledgedOrConfirmedUgx,
      "",
      "",
      "",
      "",
    ],
  ];

  const wsContrib = XLSX.utils.aoa_to_sheet(contributionRows);
  wsContrib["!cols"] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 18 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 18 },
    { wch: 30 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsContrib, "Contributions");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const safeSlug =
    data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "event";

  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${safeSlug}-detailed-report.xlsx"`,
    },
  });
}