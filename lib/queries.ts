import { db, type Listing } from "./store";
import { findUserById, getPersistentUsers } from "./persistent-users";
import { getPersistentListing, getPersistentListings } from "./persistent-listings";
import { getPersistentMessagesForUser } from "./persistent-messages";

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

export async function searchListings(params: SearchParams) {
  const q = params.q?.trim().toLowerCase();
  const min = Number(params.min) || 0;
  const max = Number(params.max) || Infinity;
  return (await allListings())
    .filter((l) => l.status === "approved" && l.availability === "available")
    .filter((l) => !params.county || l.county === params.county)
    .filter((l) => !params.category || l.category === params.category)
    .filter((l) => l.price >= min && l.price <= max)
    .filter(
      (l) => !q || [l.title, l.town, l.county, l.area].some((field) => field.toLowerCase().includes(q)),
    )
    .sort(byNewest);
}

export async function getListing(id: string) {
  return db.listings.get(id) ?? (await getPersistentListing(id));
}

export async function listingsByOwner(ownerId: string) {
  return (await allListings()).filter((l) => l.ownerId === ownerId).sort(byNewest);
}

export async function allListings() {
  const persistentListings = await getPersistentListings();
  const listingsById = new Map([
    ...db.listings,
    ...persistentListings.map((listing) => [listing.id, listing] as const),
  ]);
  return [...listingsById.values()].sort(byNewest);
}

export async function getUser(id: string) {
  return db.users.get(id) ?? (await findUserById(id));
}

export async function allUsers() {
  const persistentUsers = await getPersistentUsers();
  const usersById = new Map([...db.users, ...persistentUsers.map((user) => [user.id, user] as const)]);
  return [...usersById.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export async function messagesFor(userId: string) {
  const persistentMessages = await getPersistentMessagesForUser(userId);
  const messagesById = new Map([
    ...db.messages,
    ...persistentMessages.map((message) => [message.id, message] as const),
  ]);
  const all = [...messagesById.values()].sort((a, b) => b.createdAt - a.createdAt);
  return {
    received: all.filter((m) => m.toUserId === userId),
    sent: all.filter((m) => m.fromUserId === userId),
  };
}

export async function unreadCount(userId: string) {
  const { received } = await messagesFor(userId);
  return received.filter((message) => !message.readAt).length;
}

export async function stats() {
  const listings = await allListings();
  return {
    users: (await allUsers()).length,
    listings: listings.length,
    pending: listings.filter((l) => l.status === "pending").length,
  };
}
