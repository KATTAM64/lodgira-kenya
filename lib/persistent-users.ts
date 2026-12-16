import type { User } from "./store";

type UserRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: User["role"];
  suspended: boolean;
  created_at: number;
};

type UserUpdates = Partial<Pick<User, "name" | "phone" | "suspended">>;

class UserStorageError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getConfig() {
  const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
  const url =
    process.env.SUPABASE_URL?.trim().replace(/\/$/, "") ||
    (projectRef ? `https://${projectRef}.supabase.co` : "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error(
      "User storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or SUPABASE_PROJECT_REF and SUPABASE_SECRET_KEY.",
    );
  }
  return { url: `${url}/rest/v1/users`, key };
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    passwordHash: row.password_hash,
    role: row.role,
    suspended: row.suspended,
    createdAt: Number(row.created_at),
  };
}

async function request(path: string, init: RequestInit = {}) {
  const { url, key } = getConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("Content-Type", "application/json");
  if (!key.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${key}`);

  const response = await fetch(`${url}${path}`, {
    ...init,
    cache: "no-store",
    headers,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new UserStorageError(`Supabase user storage failed (${response.status}): ${detail}`, response.status);
  }
  return response;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const query = new URLSearchParams({ select: "*", email: `eq.${email}`, limit: "1" });
  const response = await request(`?${query}`);
  const rows = (await response.json()) as UserRow[];
  return rows[0] ? toUser(rows[0]) : null;
}

export async function findUserById(id: string): Promise<User | null> {
  const query = new URLSearchParams({ select: "*", id: `eq.${id}`, limit: "1" });
  const response = await request(`?${query}`);
  const rows = (await response.json()) as UserRow[];
  return rows[0] ? toUser(rows[0]) : null;
}

export async function getPersistentUsers(): Promise<User[]> {
  const query = new URLSearchParams({ select: "*", order: "created_at.desc" });
  const response = await request(`?${query}`);
  const rows = (await response.json()) as UserRow[];
  return rows.map(toUser);
}

export async function createPersistentUser(user: User): Promise<boolean> {
  try {
    const response = await request("", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        password_hash: user.passwordHash,
        role: user.role,
        suspended: user.suspended,
        created_at: user.createdAt,
      }),
    });
    const rows = (await response.json()) as UserRow[];
    return rows.length > 0;
  } catch (error) {
    if (error instanceof UserStorageError && error.status === 409) return false;
    throw error;
  }
}

export async function updatePersistentUser(id: string, updates: UserUpdates): Promise<User | null> {
  const query = new URLSearchParams({ id: `eq.${id}`, select: "*" });
  const response = await request(`?${query}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(updates),
  });
  const rows = (await response.json()) as UserRow[];
  return rows[0] ? toUser(rows[0]) : null;
}
