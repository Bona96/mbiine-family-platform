export interface GatheringRsvpDto {
  id: string;
  userId: string;
  memberName: string;
  status: "GOING" | "MAYBE" | "NOT_GOING";
  headcount: number;
  note: string | null;
}

export interface GatheringContributionDto {
  id: string;
  memberName: string;
  amountUgx: number;
  category: string;
  method: string;
  referenceNote: string | null;
  status: "PLEDGED" | "CONFIRMED";
}

export interface WorkspaceEventDto {
  id: string;
  title: string;
  dateLabel: string;
  locationLabel: string;
  description: string;
  footerNote: string;
  currency: string;
  isFeatured: boolean;
  categories: EventBudgetManagerCategory[];
  rsvps: GatheringRsvpDto[];
  contributions: GatheringContributionDto[];
  currentUserRsvp?: {
    status: "GOING" | "MAYBE" | "NOT_GOING";
    headcount: number;
    note: string;
  };
}
export interface ManagedBudgetItemDto {
  id: string;
  name: string;
  quantityNote: string | null;
  estimatedAmount: number;
  isBundledInCategory: boolean;
  isPriceTbd: boolean;
  sortOrder: number;
}

export interface ManagedBudgetCategoryDto {
  id: string;
  name: string;
  allocatedAmount: number;
  sortOrder: number;
  notes: string | null;
  items: ManagedBudgetItemDto[];
}

export interface ManagedEventDto {
  id: string;
  title: string;
  description: string | null;
  footerNote: string | null;
  eventDateIso: string; // YYYY-MM-DDTHH:mm
  location: string | null;
  currency: string;
  isFeatured: boolean;
  categories: ManagedBudgetCategoryDto[];
}

export type EventBudgetManagerCategory = ManagedEventDto["categories"][number];
