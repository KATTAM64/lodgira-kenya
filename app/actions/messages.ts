"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getListing } from "@/lib/queries";
import {
  createPersistentMessage,
  getPersistentMessageForUser,
  markPersistentMessagesRead,
} from "@/lib/persistent-messages";
import { db, newId, type Message } from "@/lib/store";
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

  const message: Message = {
    id: newId(),
    listingId: listing.id,
    fromUserId: user.id,
    toUserId: listing.ownerId,
    body,
    createdAt: Date.now(),
    readAt: null,
  };
  await createPersistentMessage(message);
  revalidatePath("/inbox");
  return { message: "Message sent. The owner will see it in their inbox." };
}

export async function replyToMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await rateLimit("message-reply", 30))) {
    return { error: "You're sending messages too quickly. Try again later." };
  }

  const messageId = formData.get("messageId");
  if (typeof messageId !== "string" || !messageId) return { error: "This message can't be replied to." };

  const original = db.messages.get(messageId) ?? (await getPersistentMessageForUser(messageId, user.id));
  if (!original || (original.fromUserId !== user.id && original.toUserId !== user.id)) {
    return { error: "This message is no longer available to reply to." };
  }
  const recipientId = original.fromUserId === user.id ? original.toUserId : original.fromUserId;

  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2) return { error: "Write a reply first." };
  if (body.length > 2000) return { error: "Replies can be up to 2000 characters." };

  await createPersistentMessage({
    id: newId(),
    listingId: original.listingId,
    fromUserId: user.id,
    toUserId: recipientId,
    body,
    createdAt: Date.now(),
    readAt: null,
  });
  revalidatePath("/inbox");
  return { message: "Reply sent in Lodgira." };
}

export async function markRead(formData: FormData) {
  const user = await requireUser();
  const value = formData.get("id");
  if (typeof value !== "string" || !value) return;
  const id = value === "all" ? undefined : value;
  const now = Date.now();
  await markPersistentMessagesRead(user.id, id, now);
  for (const m of db.messages.values()) {
    if (m.toUserId === user.id && !m.readAt && (!id || m.id === id)) m.readAt = now;
  }
  revalidatePath("/inbox");
}
