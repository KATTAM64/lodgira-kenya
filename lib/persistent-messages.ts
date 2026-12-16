import type { Message } from "./store";

type MessageRow = {
  id: string;
  listing_id: string;
  from_user_id: string;
  to_user_id: string;
  body: string;
  created_at: number;
  read_at: number | null;
};

function getConfig() {
  const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
  const baseUrl =
    process.env.SUPABASE_URL?.trim().replace(/\/$/, "") ||
    (projectRef ? `https://${projectRef}.supabase.co` : "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!baseUrl || !key) {
    throw new Error(
      "Message storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or SUPABASE_PROJECT_REF and SUPABASE_SECRET_KEY.",
    );
  }
  return { baseUrl, key };
}

async function request(path: string, init: RequestInit = {}) {
  const { baseUrl, key } = getConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  if (!key.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${key}`);
  const response = await fetch(`${baseUrl}/rest/v1/messages${path}`, {
    ...init,
    cache: "no-store",
    headers,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase message storage failed (${response.status}): ${detail}`);
  }
  return response;
}

function toMessage(row: MessageRow): Message {
  return {
    id: row.id,
    listingId: row.listing_id,
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    body: row.body,
    createdAt: Number(row.created_at),
    readAt: row.read_at === null ? null : Number(row.read_at),
  };
}

export async function getPersistentMessagesForUser(userId: string): Promise<Message[]> {
  const queryMessages = async (field: "from_user_id" | "to_user_id") => {
    const query = new URLSearchParams({
      select: "*",
      [field]: `eq.${userId}`,
      order: "created_at.desc",
    });
    const response = await request(`?${query}`);
    const rows = (await response.json()) as MessageRow[];
    return rows.map(toMessage);
  };
  const [sent, received] = await Promise.all([
    queryMessages("from_user_id"),
    queryMessages("to_user_id"),
  ]);
  return [...new Map([...sent, ...received].map((message) => [message.id, message])).values()].sort(
    (a, b) => b.createdAt - a.createdAt,
  );
}

export async function getPersistentMessageForRecipient(
  messageId: string,
  recipientId: string,
): Promise<Message | null> {
  const query = new URLSearchParams({
    select: "*",
    id: `eq.${messageId}`,
    to_user_id: `eq.${recipientId}`,
    limit: "1",
  });
  const response = await request(`?${query}`);
  const rows = (await response.json()) as MessageRow[];
  return rows[0] ? toMessage(rows[0]) : null;
}

export async function createPersistentMessage(message: Message): Promise<void> {
  await request("", {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
      id: message.id,
      listing_id: message.listingId,
      from_user_id: message.fromUserId,
      to_user_id: message.toUserId,
      body: message.body,
      created_at: message.createdAt,
      read_at: message.readAt,
    }),
  });
}

export async function markPersistentMessagesRead(
  userId: string,
  messageId: string | undefined,
  readAt: number,
) {
  const query = new URLSearchParams({ to_user_id: `eq.${userId}`, read_at: "is.null" });
  if (messageId) query.set("id", `eq.${messageId}`);
  await request(`?${query}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ read_at: readAt }),
  });
}

export async function deletePersistentMessagesForListing(listingId: string): Promise<void> {
  const query = new URLSearchParams({ listing_id: `eq.${listingId}` });
  await request(`?${query}`, { method: "DELETE" });
}
