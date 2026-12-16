"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createSession,
  destroySession,
  hashPassword,
  isAdminEmail,
  verifyPassword,
} from "@/lib/auth";
import { createPersistentUser, findUserByEmail } from "@/lib/persistent-users";
import { rateLimit } from "@/lib/rate-limit";
import { newId, type User } from "@/lib/store";

export interface FormState {
  error?: string;
  message?: string;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{9,15}$/, "Enter a valid phone number, e.g. +254712345678"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit("register"))) return { error: "Too many attempts. Try again in 15 minutes." };

  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, phone, password } = parsed.data;

  const exists = await findUserByEmail(email);
  if (exists) return { error: "An account with this email already exists. Try logging in." };

  const user: User = {
    id: newId(),
    name,
    email,
    phone: phone.replace(/\s/g, ""),
    passwordHash: hashPassword(password),
    role: isAdminEmail(email) ? "admin" : "user",
    suspended: false,
    createdAt: Date.now(),
  };
  if (!(await createPersistentUser(user))) {
    return { error: "An account with this email already exists. Try logging in." };
  }
  await createSession(user.id);

  redirect("/dashboard");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit("login"))) return { error: "Too many attempts. Try again in 15 minutes." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = await findUserByEmail(email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Invalid email or password." };
  }
  if (user.suspended) return { error: "This account has been suspended. Contact support." };

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
