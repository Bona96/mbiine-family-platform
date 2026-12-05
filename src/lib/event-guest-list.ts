export interface GuestListEntry {
  id: string;
  displayName: string;
  companionNote?: string | null;
  guestCount: number;
  status?: "GOING" | "MAYBE" | "NOT_GOING";
}

export function formatWhatsAppGuestList(
  eventTitle: string,
  dateLabel: string,
  entries: GuestListEntry[]
): string {
  const activeEntries = entries.filter(
    (e) => !e.status || e.status === "GOING"
  );

  const lines = activeEntries.map((entry, index) => {
    const cleanNote = entry.companionNote?.trim();
    const suffix = cleanNote
      ? cleanNote.startsWith("+")
        ? ` ${cleanNote}`
        : ` — ${cleanNote}`
      : entry.guestCount > 0
        ? ` + ${entry.guestCount}`
        : "";
    return `${index + 1}. ${entry.displayName}${suffix}`;
  });

  const totalPeople = activeEntries.reduce(
    (sum, e) => sum + 1 + Math.max(0, e.guestCount),
    0
  );

  return [
    `${eventTitle.toUpperCase()} (${dateLabel.toUpperCase()}) GUEST LIST.`,
    ``,
    ...(lines.length > 0 ? lines : ["No guests registered yet."]),
    ``,
    `Total Registered Entries: ${activeEntries.length} | Estimated Headcount: ${totalPeople}`,
  ].join("\n");
}