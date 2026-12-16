import { randomBytes, randomUUID } from "node:crypto";
import type { Category } from "./constants";

export type Role = "user" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: Role;
  verified: boolean;
  suspended: boolean;
  createdAt: number;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface Otp {
  userId: string;
  code: string;
  channel: "email" | "phone";
  expiresAt: number;
  attempts: number;
}

export type ListingStatus = "pending" | "approved" | "rejected";
export type Availability = "available" | "rented";

export interface Listing {
  id: string;
  ownerId: string;
  title: string;
  category: Category;
  propertyType: string;
  description: string;
  county: string;
  town: string;
  area: string;
  address: string;
  price: number;
  pricePeriod: "month" | "night";
  bedrooms: number | null;
  bathrooms: number | null;
  size: string;
  amenities: string[];
  contactPhone: string;
  whatsapp: string;
  deposit: string;
  paymentMethod: string;
  conditions: string;
  photos: string[];
  status: ListingStatus;
  availability: Availability;
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  id: string;
  listingId: string;
  fromUserId: string;
  toUserId: string;
  body: string;
  createdAt: number;
  readAt: number | null;
}

export interface Photo {
  id: string;
  contentType: string;
  data: Buffer;
}

interface Db {
  users: Map<string, User>;
  sessions: Map<string, Session>;
  otps: Map<string, Otp>;
  listings: Map<string, Listing>;
  messages: Map<string, Message>;
  photos: Map<string, Photo>;
  rateLimits: Map<string, { count: number; resetAt: number }>;
}

export function newId() {
  return randomUUID();
}

function createDb(): Db {
  const db: Db = {
    users: new Map(),
    sessions: new Map(),
    otps: new Map(),
    listings: new Map(),
    messages: new Map(),
    photos: new Map(),
    rateLimits: new Map(),
  };
  seed(db);
  return db;
}

function seed(db: Db) {
  const host: User = {
    id: newId(),
    name: "Lodgira Demo Host",
    email: "host@lodgira.demo",
    phone: "+254700000000",
    // Random unusable hash: the demo host owns sample listings but cannot sign in.
    passwordHash: `disabled:${randomBytes(16).toString("hex")}`,
    role: "user",
    verified: true,
    suspended: false,
    createdAt: Date.now(),
  };
  db.users.set(host.id, host);

  const base = {
    ownerId: host.id,
    contactPhone: "+254700000000",
    whatsapp: "+254700000000",
    paymentMethod: "M-Pesa or bank transfer",
    availability: "available" as const,
  };

  const samples: Omit<Listing, keyof typeof base | "id" | "createdAt" | "updatedAt">[] = [
    {
      title: "Bright 2-bedroom apartment with city views",
      category: "residential",
      propertyType: "Apartment",
      description:
        "Spacious two-bedroom apartment on the 6th floor with an open-plan kitchen, balcony and backup generator. Walking distance to Yaya Centre.",
      county: "Nairobi",
      town: "Nairobi",
      area: "Kilimani",
      address: "Argwings Kodhek Rd",
      price: 65000,
      pricePeriod: "month",
      bedrooms: 2,
      bathrooms: 2,
      size: "95 sqm",
      amenities: ["Parking", "Lift", "Backup generator", "Borehole", "24h security"],
      deposit: "1 month",
      conditions: "No pets. Minimum 12-month lease.",
      photos: ["/seed/kilimani-apartment.png"],
      status: "approved",
    },
    {
      title: "Beachfront Swahili cottage",
      category: "bnb",
      propertyType: "Cottage",
      description:
        "Private makuti-roof cottage steps from the beach. Sleeps four, with a terrace, outdoor shower and daily housekeeping.",
      county: "Mombasa",
      town: "Mombasa",
      area: "Nyali",
      address: "Mount Kenya Rd",
      price: 8500,
      pricePeriod: "night",
      bedrooms: 2,
      bathrooms: 1,
      size: "",
      amenities: ["Wi-Fi", "Beach access", "Air conditioning", "Housekeeping"],
      deposit: "50% to book",
      conditions: "Check-in 2pm, check-out 10am.",
      photos: ["/seed/nyali-bnb.png"],
      status: "approved",
    },
    {
      title: "Ground-floor retail shop on Oginga Odinga St",
      category: "shop",
      propertyType: "Retail shop",
      description: "High foot-traffic shop with glass frontage, roller shutter, tiled floor and a small store room.",
      county: "Kisumu",
      town: "Kisumu",
      area: "CBD",
      address: "Oginga Odinga St",
      price: 35000,
      pricePeriod: "month",
      bedrooms: null,
      bathrooms: 1,
      size: "40 sqm",
      amenities: ["Roller shutter", "Water", "Token electricity"],
      deposit: "2 months",
      conditions: "Goodwill not required.",
      photos: ["/seed/kisumu-shop.png"],
      status: "approved",
    },
    {
      title: "Lakeside boutique hotel room",
      category: "hotel",
      propertyType: "Hotel room",
      description: "Deluxe king room with a private veranda overlooking Lake Naivasha. Breakfast included.",
      county: "Nakuru",
      town: "Naivasha",
      area: "Moi South Lake Rd",
      address: "Moi South Lake Rd",
      price: 12000,
      pricePeriod: "night",
      bedrooms: 1,
      bathrooms: 1,
      size: "",
      amenities: ["Breakfast", "Wi-Fi", "Pool", "Parking"],
      deposit: "Full payment on booking",
      conditions: "Free cancellation up to 48 hours before arrival.",
      photos: ["/seed/naivasha-hotel.png"],
      status: "approved",
    },
    {
      title: "4-bedroom stone house on half an acre",
      category: "house",
      propertyType: "Standalone house",
      description:
        "Family home with all bedrooms en suite, mature garden, DSQ and a double garage. Quiet cul-de-sac near Karen Hub.",
      county: "Nairobi",
      town: "Nairobi",
      area: "Karen",
      address: "Bogani Rd",
      price: 180000,
      pricePeriod: "month",
      bedrooms: 4,
      bathrooms: 5,
      size: "0.5 acre",
      amenities: ["Garden", "DSQ", "Double garage", "Electric fence", "Borehole"],
      deposit: "2 months",
      conditions: "Pets allowed.",
      photos: ["/seed/karen-house.png"],
      status: "approved",
    },
    {
      title: "Fitted restaurant space in Westlands",
      category: "restaurant",
      propertyType: "Restaurant premises",
      description: "Fully fitted kitchen with extraction, cold room and seating for 60. Ideal for a café or grill.",
      county: "Nairobi",
      town: "Nairobi",
      area: "Westlands",
      address: "Woodvale Grove",
      price: 250000,
      pricePeriod: "month",
      bedrooms: null,
      bathrooms: 2,
      size: "220 sqm",
      amenities: ["Kitchen extraction", "Cold room", "Parking", "Signage space"],
      deposit: "3 months",
      conditions: "Service charge billed separately.",
      photos: ["/seed/westlands-restaurant.png"],
      status: "approved",
    },
    {
      title: "Open-plan office floor in Eldoret town",
      category: "commercial",
      propertyType: "Office",
      description: "Partitioned office floor with fibre internet, meeting room and reserved parking.",
      county: "Uasin Gishu",
      town: "Eldoret",
      area: "Uganda Rd",
      address: "Uganda Rd",
      price: 90000,
      pricePeriod: "month",
      bedrooms: null,
      bathrooms: 2,
      size: "300 sqm",
      amenities: ["Fibre internet", "Lift", "Parking", "Backup generator"],
      deposit: "2 months",
      conditions: "",
      photos: ["/seed/eldoret-office.png"],
      status: "approved",
    },
    {
      title: "Bedsitter near Nyeri town (awaiting review)",
      category: "residential",
      propertyType: "Bedsitter",
      description: "Clean bedsitter with tiled floors and a shared compound. Example of a listing waiting for admin approval.",
      county: "Nyeri",
      town: "Nyeri",
      area: "Ruring'u",
      address: "",
      price: 8000,
      pricePeriod: "month",
      bedrooms: 0,
      bathrooms: 1,
      size: "",
      amenities: ["Water", "Security"],
      deposit: "1 month",
      conditions: "",
      photos: [],
      status: "pending",
    },
  ];

  samples.forEach((s, i) => {
    const createdAt = Date.now() - i * 3_600_000;
    const listing: Listing = { ...base, ...s, id: newId(), createdAt, updatedAt: createdAt };
    db.listings.set(listing.id, listing);
  });
}

const globalForDb = globalThis as unknown as { __lodgiraDb?: Db };

export const db: Db = (globalForDb.__lodgiraDb ??= createDb());
