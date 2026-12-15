import type { Metadata } from "next";
import { createListing } from "@/app/actions/listings";
import { ListingForm } from "@/components/listing-form";
import { requireVerifiedUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New listing" };

export default async function NewListingPage() {
  await requireVerifiedUser();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold">Create a listing</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          New listings are reviewed by our team before they appear in search.
        </p>
      </div>
      <div className="rounded-lg border border-border bg-card p-6">
        <ListingForm action={createListing} />
      </div>
    </div>
  );
}
