import { db, type Listing } from "./store";
import { findUserById, getPersistentUsers } from "./persistent-users";

export interface SearchParams {
  q?: string;
  county?: string;
  category?: string;
  min?: string;
  max?: string;
}

function byNewest(a: Listing, b: Listing) {
  return b.createdAt - a.createdAt;
}

export function searchListings(params: SearchParams) {
  const q = params.q?.trim().toLowerCase();
  const min = Number(params.min) || 0;
  const max = Number(params.max) || Infinity;
  return [...db.listings.values()]
    .filter((l) => l.status === "approved" && l.availability === "available")
    .filter((l) => !params.county || l.county === params.county)
    .filter((l) => !params.category || l.category === params.category)
    .filter((l) => l.price >= min && l.price <= max)
    .filter(
      (l) => !q || [l.title, l.town, l.county, l.area].some((field) => field.toLowerCase().includes(q)),
    )
    .sort(byNewest);
}

export function getListing(id: string) {
  return db.listings.get(id) ?? null;
}

export function listingsByOwner(ownerId: string) {
  return [...db.listings.values()].filter((l) => l.ownerId === ownerId).sort(byNewest);
}

export function allListings() {
  return [...db.listings.values()].sort(byNewest);
}

export async function getUser(id: string) {
  return db.users.get(id) ?? (await findUserById(id));
}

export async function allUsers() {
  const persistentUsers = await getPersistentUsers();
  const usersById = new Map([...db.users, ...persistentUsers.map((user) => [user.id, user] as const)]);
  return [...usersById.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export function messagesFor(userId: string) {
  const all = [...db.messages.values()].sort((a, b) => b.createdAt - a.createdAt);
  return {
    received: all.filter((m) => m.toUserId === userId),
    sent: all.filter((m) => m.fromUserId === userId),
  };
}

export function unreadCount(userId: string) {
  let n = 0;
  for (const m of db.messages.values()) if (m.toUserId === userId && !m.readAt) n++;
  return n;
}

export async function stats() {
  const listings = [...db.listings.values()];
  return {
    users: (await allUsers()).length,
    listings: listings.length,
    pending: listings.filter((l) => l.status === "pending").length,
  };
}
