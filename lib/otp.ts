import { randomInt } from "node:crypto";
import { db, type User } from "./store";

const OTP_TTL_MS = 10 * 60 * 1000;
export const DEMO_CODE = "123456";

function providerConfigured(channel: "email" | "phone") {
  if (channel === "email") return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM,
  );
}

export function usesDemoCode(channel: "email" | "phone") {
  return !providerConfigured(channel);
}

async function deliver(user: User, channel: "email" | "phone", code: string) {
  const text = `Your Lodgira verification code is ${code}. It expires in 10 minutes.`;
  if (channel === "email") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM, to: user.email, subject: "Your Lodgira code", text }),
    });
    if (!res.ok) throw new Error(`Resend failed with ${res.status}`);
    return;
  }
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: user.phone, From: process.env.TWILIO_FROM!, Body: text }),
  });
  if (!res.ok) throw new Error(`Twilio failed with ${res.status}`);
}

export async function issueOtp(user: User, channel: "email" | "phone") {
  const demo = usesDemoCode(channel);
  const code = demo ? DEMO_CODE : String(randomInt(0, 1_000_000)).padStart(6, "0");
  db.otps.set(user.id, { userId: user.id, code, channel, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
  if (!demo) await deliver(user, channel, code);
  return { demo };
}

export function checkOtp(userId: string, code: string): "ok" | "expired" | "invalid" | "locked" {
  const otp = db.otps.get(userId);
  if (!otp || otp.expiresAt < Date.now()) return "expired";
  if (otp.attempts >= 5) return "locked";
  otp.attempts += 1;
  if (otp.code !== code.trim()) return "invalid";
  db.otps.delete(userId);
  return "ok";
}
