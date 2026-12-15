"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createSession,
  destroySession,
  getCurrentUser,
  hashPassword,
  isAdminEmail,
  verifyPassword,
} from "@/lib/auth";
import { checkOtp, issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { db, newId, type User } from "@/lib/store";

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
  channel: z.enum(["email", "phone"]),
});

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit("register"))) return { error: "Too many attempts. Try again in 15 minutes." };

  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, phone, password, channel } = parsed.data;

  const exists = [...db.users.values()].some((u) => u.email === email);
  if (exists) return { error: "An account with this email already exists. Try logging in." };

  const user: User = {
    id: newId(),
    name,
    email,
    phone: phone.replace(/\s/g, ""),
    passwordHash: hashPassword(password),
    role: isAdminEmail(email) ? "admin" : "user",
    verified: false,
    suspended: false,
    createdAt: Date.now(),
  };
  db.users.set(user.id, user);
  await createSession(user.id);

  try {
    await issueOtp(user, channel);
  } catch (err) {
    console.error("OTP delivery failed", err);
  }
  redirect("/verify");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await rateLimit("login"))) return { error: "Too many attempts. Try again in 15 minutes." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = [...db.users.values()].find((u) => u.email === email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Invalid email or password." };
  }
  if (user.suspended) return { error: "This account has been suspended. Contact support." };

  await createSession(user.id);
  redirect(user.verified ? safeNext(formData.get("next")) : "/verify");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function verifyCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!(await rateLimit("otp", 15))) return { error: "Too many attempts. Try again in 15 minutes." };

  const result = checkOtp(user.id, String(formData.get("code") ?? ""));
  if (result === "expired") return { error: "This code has expired. Request a new one." };
  if (result === "locked") return { error: "Too many wrong codes. Request a new one." };
  if (result === "invalid") return { error: "That code is not correct." };

  user.verified = true;
  redirect("/dashboard");
}

export async function resendCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!(await rateLimit("otp-resend", 5))) return { error: "Too many requests. Try again in 15 minutes." };

  const channel = formData.get("channel") === "phone" ? "phone" : "email";
  try {
    await issueOtp(user, channel);
  } catch (err) {
    console.error("OTP delivery failed", err);
    return { error: "We couldn't send the code. Try the other channel." };
  }
  return { message: channel === "phone" ? `New code sent to ${user.phone}.` : `New code sent to ${user.email}.` };
}
