"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireUser } from "@/lib/auth";
import {
  ALLOWED_PHOTO_TYPES,
  CATEGORY_VALUES,
  COUNTIES,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
} from "@/lib/constants";
import {
  deletePersistentListing,
  deleteListingPhotos,
  getPersistentListing,
  savePersistentListing,
  updatePersistentListing,
  uploadListingPhoto,
} from "@/lib/persistent-listings";
import { deletePersistentMessagesForListing } from "@/lib/persistent-messages";
import { db, newId, type Listing } from "@/lib/store";
import type { FormState } from "./auth";

const optionalInt = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z.coerce.number().int().min(0).max(100).nullable(),
);
const text = (max: number) => z.string().trim().max(max).default("");

const listingSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
  category: z.enum(CATEGORY_VALUES, { message: "Choose a category" }),
  propertyType: text(60),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(4000),
  county: z.enum(COUNTIES, { message: "Choose a county" }),
  town: z.string().trim().min(2, "Enter the town").max(60),
  area: text(80),
  address: text(160),
  price: z.coerce.number({ message: "Enter a price" }).int().positive("Price must be greater than 0").max(100_000_000),
  pricePeriod: z.enum(["month", "night"]),
  bedrooms: optionalInt,
  bathrooms: optionalInt,
  size: text(40),
  amenities: text(500),
  contactPhone: z.string().trim().regex(/^\+?[0-9 ]{9,15}$/, "Enter a valid contact phone"),
  whatsapp: z.string().trim().regex(/^(\+?[0-9 ]{9,15})?$/, "Enter a valid WhatsApp number").default(""),
  deposit: text(80),
  paymentMethod: text(80),
  conditions: text(1000),
});

function parseListing(formData: FormData) {
  const raw: Record<string, FormDataEntryValue> = {};
  for (const key of Object.keys(listingSchema.shape)) {
    const value = formData.get(key);
    if (value !== null) raw[key] = value;
  }
  const parsed = listingSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const { amenities, ...rest } = parsed.data;
  return {
    data: {
      ...rest,
      amenities: amenities.split(",").map((a) => a.trim()).filter(Boolean).slice(0, 30),
    },
  } as const;
}

async function savePhotos(formData: FormData, existingCount: number) {
  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (existingCount + files.length > MAX_PHOTOS) return { error: `You can add up to ${MAX_PHOTOS} photos.` } as const;
  for (const file of files) {
    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) return { error: "Photos must be JPG, PNG or WEBP." } as const;
    if (file.size > MAX_PHOTO_BYTES) return { error: "Each photo must be 5 MB or smaller." } as const;
  }
  const urls: string[] = [];
  for (const file of files) {
    const id = newId();
    urls.push(await uploadListingPhoto(id, file));
  }
  return { urls } as const;
}

async function deletePhotoBlobs(urls: string[]) {
  await deleteListingPhotos(urls);
  for (const url of urls) {
    const id = url.match(/^\/api\/photos\/(.+)$/)?.[1];
    if (id) db.photos.delete(id);
  }
}

export async function createListing(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseListing(formData);
  if ("error" in parsed) return { error: parsed.error };
  const photos = await savePhotos(formData, 0);
  if ("error" in photos) return { error: photos.error };

  const now = Date.now();
  const listing: Listing = {
    ...parsed.data,
    id: newId(),
    ownerId: user.id,
    photos: photos.urls,
    status: "pending",
    availability: "available",
    createdAt: now,
    updatedAt: now,
  };
  await savePersistentListing(listing);
  redirect("/dashboard?created=1");
}

export async function updateListing(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(formData.get("id"));
  const listing = db.listings.get(id) ?? (await getPersistentListing(id));
  if (!listing) return { error: "Listing not found." };

  const parsed = parseListing(formData);
  if ("error" in parsed) return { error: parsed.error };

  const remove = new Set(formData.getAll("removePhotos").map(String));
  const kept = listing.photos.filter((p) => !remove.has(p));
  const photos = await savePhotos(formData, kept.length);
  if ("error" in photos) return { error: photos.error };

  const status = formData.get("status");
  const availability = formData.get("availability");
  await deletePhotoBlobs(listing.photos.filter((p) => remove.has(p)));
  Object.assign(listing, parsed.data, {
    photos: [...kept, ...photos.urls],
    status: status === "approved" || status === "rejected" || status === "pending" ? status : listing.status,
    availability: availability === "rented" ? "rented" : "available",
    updatedAt: Date.now(),
  });
  if (db.listings.has(listing.id)) db.listings.set(listing.id, listing);
  else await updatePersistentListing(listing.id, listing);
  redirect("/admin?tab=listings");
}

async function ownedListing(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  const listing = db.listings.get(id) ?? (await getPersistentListing(id));
  if (!listing || (listing.ownerId !== user.id && user.role !== "admin")) return null;
  return listing;
}

export async function toggleAvailability(formData: FormData) {
  const listing = await ownedListing(formData);
  if (!listing) return;
  listing.availability = listing.availability === "available" ? "rented" : "available";
  listing.updatedAt = Date.now();
  if (!db.listings.has(listing.id)) await updatePersistentListing(listing.id, listing);
  revalidatePath("/dashboard");
}

export async function deleteListing(formData: FormData) {
  const listing = await ownedListing(formData);
  if (!listing) return;
  await deletePhotoBlobs(listing.photos);
  db.listings.delete(listing.id);
  await deletePersistentListing(listing.id);
  await deletePersistentMessagesForListing(listing.id);
  for (const [id, m] of db.messages) if (m.listingId === listing.id) db.messages.delete(id);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}

export async function setListingStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const listing = db.listings.get(id) ?? (await getPersistentListing(id));
  const status = formData.get("status");
  if (!listing || (status !== "approved" && status !== "rejected")) return;
  listing.status = status;
  listing.updatedAt = Date.now();
  if (!db.listings.has(listing.id)) await updatePersistentListing(listing.id, listing);
  revalidatePath("/admin");
}
