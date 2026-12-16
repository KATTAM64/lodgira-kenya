import type { Category } from "./constants";
import type { Availability, Listing, ListingStatus } from "./store";

type ListingRow = {
  id: string;
  owner_id: string;
  title: string;
  category: Category;
  property_type: string;
  description: string;
  county: string;
  town: string;
  area: string;
  address: string;
  price: number;
  price_period: "month" | "night";
  bedrooms: number | null;
  bathrooms: number | null;
  size: string;
  amenities: string[];
  contact_phone: string;
  whatsapp: string;
  deposit: string;
  payment_method: string;
  conditions: string;
  photos: string[];
  status: ListingStatus;
  availability: Availability;
  created_at: number;
  updated_at: number;
};

class SupabaseError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getSupabaseConfig() {
  const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
  const baseUrl =
    process.env.SUPABASE_URL?.trim().replace(/\/$/, "") ||
    (projectRef ? `https://${projectRef}.supabase.co` : "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!baseUrl || !key) {
    throw new Error(
      "User storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or SUPABASE_PROJECT_REF and SUPABASE_SECRET_KEY.",
    );
  }
  return { baseUrl, key };
}

async function supabaseRequest(path: string, init: RequestInit = {}) {
  const { baseUrl, key } = getSupabaseConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  if (!key.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${key}`);
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new SupabaseError(`Supabase request failed (${response.status}): ${detail}`, response.status);
  }
  return response;
}

function toListing(row: ListingRow): Listing {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    category: row.category,
    propertyType: row.property_type,
    description: row.description,
    county: row.county,
    town: row.town,
    area: row.area,
    address: row.address,
    price: Number(row.price),
    pricePeriod: row.price_period,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    size: row.size,
    amenities: row.amenities,
    contactPhone: row.contact_phone,
    whatsapp: row.whatsapp,
    deposit: row.deposit,
    paymentMethod: row.payment_method,
    conditions: row.conditions,
    photos: row.photos,
    status: row.status,
    availability: row.availability,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

function toRow(listing: Listing): ListingRow {
  return {
    id: listing.id,
    owner_id: listing.ownerId,
    title: listing.title,
    category: listing.category,
    property_type: listing.propertyType,
    description: listing.description,
    county: listing.county,
    town: listing.town,
    area: listing.area,
    address: listing.address,
    price: listing.price,
    price_period: listing.pricePeriod,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    size: listing.size,
    amenities: listing.amenities,
    contact_phone: listing.contactPhone,
    whatsapp: listing.whatsapp,
    deposit: listing.deposit,
    payment_method: listing.paymentMethod,
    conditions: listing.conditions,
    photos: listing.photos,
    status: listing.status,
    availability: listing.availability,
    created_at: listing.createdAt,
    updated_at: listing.updatedAt,
  };
}

export async function getPersistentListings(): Promise<Listing[]> {
  const query = new URLSearchParams({ select: "*", order: "created_at.desc" });
  const response = await supabaseRequest(`/rest/v1/listings?${query}`);
  const rows = (await response.json()) as ListingRow[];
  return rows.map(toListing);
}

export async function getPersistentListing(id: string): Promise<Listing | null> {
  const query = new URLSearchParams({ select: "*", id: `eq.${id}`, limit: "1" });
  const response = await supabaseRequest(`/rest/v1/listings?${query}`);
  const rows = (await response.json()) as ListingRow[];
  return rows[0] ? toListing(rows[0]) : null;
}

export async function savePersistentListing(listing: Listing): Promise<void> {
  await supabaseRequest("/rest/v1/listings", {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(toRow(listing)),
  });
}

export async function updatePersistentListing(
  id: string,
  listing: Listing,
): Promise<Listing | null> {
  const query = new URLSearchParams({ id: `eq.${id}`, select: "*" });
  const row = toRow(listing);
  const updates = { ...row };
  Reflect.deleteProperty(updates, "id");
  const response = await supabaseRequest(`/rest/v1/listings?${query}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify(updates),
  });
  const rows = (await response.json()) as ListingRow[];
  return rows[0] ? toListing(rows[0]) : null;
}

export async function deletePersistentListing(id: string): Promise<void> {
  const query = new URLSearchParams({ id: `eq.${id}` });
  await supabaseRequest(`/rest/v1/listings?${query}`, { method: "DELETE" });
}

export async function uploadListingPhoto(id: string, file: File): Promise<string> {
  const { baseUrl } = getSupabaseConfig();
  const response = await supabaseRequest(`/storage/v1/object/listing-photos/${id}`, {
    method: "POST",
    headers: {
      "Content-Type": file.type,
      "x-upsert": "false",
    },
    body: await file.arrayBuffer(),
  });
  await response.body?.cancel();
  return `${baseUrl}/storage/v1/object/public/listing-photos/${id}`;
}

export async function deleteListingPhotos(urls: string[]): Promise<void> {
  const { baseUrl } = getSupabaseConfig();
  const prefix = `${baseUrl}/storage/v1/object/public/listing-photos/`;
  for (const url of urls) {
    if (!url.startsWith(prefix)) continue;
    const id = url.slice(prefix.length);
    if (!id || id.includes("/")) continue;
    await supabaseRequest(`/storage/v1/object/listing-photos/${id}`, { method: "DELETE" });
  }
}

export function isSupabaseConflict(error: unknown) {
  return error instanceof SupabaseError && error.status === 409;
}
