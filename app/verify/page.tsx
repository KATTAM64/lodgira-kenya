import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth-card";
import { VerifyForm } from "@/components/auth-forms";
import { requireUser } from "@/lib/auth";
import { DEMO_CODE, usesDemoCode } from "@/lib/otp";
import { db } from "@/lib/store";

export const metadata: Metadata = { title: "Verify your account" };

export default async function VerifyPage() {
  const user = await requireUser();
  if (user.verified) redirect("/dashboard");
  const channel = db.otps.get(user.id)?.channel ?? "email";
  const destination = channel === "phone" ? user.phone : user.email;

  return (
    <AuthCard
      title="Verify your account"
      subtitle={
        <>
          {"We sent a 6-digit code to "}
          <strong className="text-foreground">{destination}</strong>
          {". It expires in 10 minutes."}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {usesDemoCode(channel) && (
          <p role="note" className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
            {`Demo mode: no ${channel === "phone" ? "SMS" : "email"} provider is connected, so use code `}
            <strong className="font-mono">{DEMO_CODE}</strong>.
          </p>
        )}
        <VerifyForm />
      </div>
    </AuthCard>
  );
}
