"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getListing } from "@/lib/queries";
import { db, newId } from "@/lib/store";
import type { FormState } from "./auth";

export async function sendMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await rateLimit("message", 30))) return { error: "You're sending messages too quickly. Try again later." };

  const listing = await getListing(String(formData.get("listingId")));
  if (!listing || listing.status !== "approved") return { error: "This listing is not available." };
  if (listing.ownerId === user.id) return { error: "You can't message yourself about your own listing." };

  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2) return { error: "Write a message first." };
  if (body.length > 2000) return { error: "Messages can be up to 2000 characters." };

  const id = newId();
  db.messages.set(id, {
    id,
    listingId: listing.id,
    fromUserId: user.id,
    toUserId: listing.ownerId,
    body,
    createdAt: Date.now(),
    readAt: null,
  });
  return { message: "Message sent. The owner will see it in their inbox." };
}

export async function markRead(formData: FormData) {
  const user = await requireUser();
  const id = formData.get("id");
  const now = Date.now();
  for (const m of db.messages.values()) {
    if (m.toUserId === user.id && !m.readAt && (id === "all" || m.id === id)) m.readAt = now;
  }
  revalidatePath("/inbox");
}
