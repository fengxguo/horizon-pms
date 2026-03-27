import type {
  Reservation,
  Property,
  Guest,
  ReservationService,
  Payment,
  Comment,
  OwnerStatement,
  StatementLineItem,
  Room,
  PropertyPhoto,
  PropertyFile,
  NightlyRateRange,
  PropertyService,
  User,
  Resort,
} from "@/generated/prisma/client";

// ─── Session ────────────────────────────────────────────────────────────────

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  companyId: string;
  language?: string;
}

// ─── Relations ──────────────────────────────────────────────────────────────

export type ReservationWithRelations = Reservation & {
  property: Property;
  guest: Guest | null;
  services: ReservationService[];
  payments: Payment[];
  comments: (Comment & { user: Pick<User, "id" | "name" | "avatarUrl"> })[];
  createdByUser: Pick<User, "id" | "name"> | null;
};

export type PropertyWithRelations = Property & {
  owner: Pick<User, "id" | "name" | "email"> | null;
  resort: Resort | null;
  rooms: Room[];
  photos: PropertyPhoto[];
  files: PropertyFile[];
  nightlyRates: NightlyRateRange[];
  propertyServices: PropertyService[];
  reservations?: Reservation[];
};

// ─── Calendar ───────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  propertyId: string;
  propertyCode: string;
  propertyTitle: string;
  reservationId?: string;
  title: string;
  start: string; // ISO date
  end: string; // ISO date
  type: "reservation" | "owner_booking" | "owner_staying" | "maintenance" | "blocked";
  status: string;
  guestName?: string;
  color?: string;
}

// ─── Statements ─────────────────────────────────────────────────────────────

export type StatementWithLineItems = OwnerStatement & {
  lineItems: StatementLineItem[];
  property: Pick<Property, "id" | "code" | "titleEn">;
};

// ─── Pricing ────────────────────────────────────────────────────────────────

export interface PricingResult {
  accommodationBase: number;
  accommodationTotal: number;
  salesTaxOnAccommodation: number;
  touristTaxOnAccommodation: number;
  houseTotal: number;
  servicesTotals: {
    title?: string;
    baseAmount: number;
    finalAmount: number;
    salesTax: number;
    touristTax: number;
    total: number;
  }[];
  reservationTotal: number;
  baseCommissionAmount: number;
  monthlyTotals: {
    month: string;
    accommodationAmount: number;
    nights: number;
  }[];
}

// ─── API Response ───────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ─── Date Range ─────────────────────────────────────────────────────────────

export interface DateRange {
  start: Date | string;
  end: Date | string;
}
