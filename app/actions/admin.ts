"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/store";
import type { FormState } from "./auth";

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  phone: z.string().trim().regex(/^\+?[0-9 ]{9,15}$/, "Enter a valid phone number"),
});

export async function updateUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const user = db.users.get(String(formData.get("id")));
  if (!user) return { error: "User not found." };

  const parsed = userSchema.safeParse({ name: formData.get("name"), phone: formData.get("phone") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  user.name = parsed.data.name;
  user.phone = parsed.data.phone.replace(/\s/g, "");
  user.verified = formData.get("verified") === "on";
  user.suspended = user.role === "admin" ? false : formData.get("suspended") === "on";
  if (user.suspended) {
    for (const [token, s] of db.sessions) if (s.userId === user.id) db.sessions.delete(token);
  }
  redirect("/admin?tab=users");
}

export async function toggleSuspend(formData: FormData) {
  await requireAdmin();
  const user = db.users.get(String(formData.get("id")));
  if (!user || user.role === "admin") return;
  user.suspended = !user.suspended;
  if (user.suspended) {
    for (const [token, s] of db.sessions) if (s.userId === user.id) db.sessions.delete(token);
  }
  revalidatePath("/admin");
}

export async function markVerified(formData: FormData) {
  await requireAdmin();
  const user = db.users.get(String(formData.get("id")));
  if (!user) return;
  user.verified = true;
  revalidatePath("/admin");
}
