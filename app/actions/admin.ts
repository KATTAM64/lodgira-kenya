"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { findUserById, updatePersistentUser } from "@/lib/persistent-users";
import type { FormState } from "./auth";

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  phone: z.string().trim().regex(/^\+?[0-9 ]{9,15}$/, "Enter a valid phone number"),
});

export async function updateUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const user = await findUserById(String(formData.get("id")));
  if (!user) return { error: "User not found." };

  const parsed = userSchema.safeParse({ name: formData.get("name"), phone: formData.get("phone") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await updatePersistentUser(user.id, {
    name: parsed.data.name,
    phone: parsed.data.phone.replace(/\s/g, ""),
    suspended: user.role === "admin" ? false : formData.get("suspended") === "on",
  });
  redirect("/admin?tab=users");
}

export async function toggleSuspend(formData: FormData) {
  await requireAdmin();
  const user = await findUserById(String(formData.get("id")));
  if (!user || user.role === "admin") return;
  await updatePersistentUser(user.id, { suspended: !user.suspended });
  revalidatePath("/admin");
}
