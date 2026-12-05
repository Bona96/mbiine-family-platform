import { ImageResponse } from "next/og";
import { formatUgx, getEventExportPayload } from "@/lib/event-export";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function EventOgImage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const data = await getEventExportPayload(eventId);

  if (!data) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#0f172a",
            color: "#ffffff",
            fontSize: 40,
            fontWeight: 700,
          }}
        >
          Mbiine Family Portal
        </div>
      ),
      size
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 56px",
          background: "linear-gradient(135deg, #0f172a 0%, #164e63 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 22, color: "#38bdf8", fontWeight: 700 }}>
            MBIINE FAMILY EVENT BUDGET
          </div>
          <div style={{ fontSize: 48, fontWeight: 800, lineHeight: 1.15 }}>
            {data.title}
          </div>
          <div style={{ fontSize: 24, color: "#cbd5e1", marginTop: 6 }}>
            {data.dateLabel} • {data.locationLabel} • {data.goingHeadcount} Going
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 14,
            marginTop: 16,
          }}
        >
          {data.categories.slice(0, 6).map((cat) => (
            <div
              key={cat.id}
              style={{
                background: "rgba(255,255,255,0.12)",
                borderRadius: 12,
                padding: "10px 18px",
                fontSize: 22,
              }}
            >
              {cat.name}: {formatUgx(cat.allocatedAmount)}
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.2)",
            paddingTop: 20,
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          <span style={{ color: "#fbbf24" }}>
            Total Budget: {formatUgx(data.totalBudgetUgx)}
          </span>
          <span style={{ color: "#34d399" }}>
            Confirmed: {formatUgx(data.totalConfirmedUgx)}
          </span>
        </div>
      </div>
    ),
    size
  );
}