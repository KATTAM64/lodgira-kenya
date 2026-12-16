import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateListing } from "@/app/actions/listings";
import { ListingForm } from "@/components/listing-form";
import { requireAdmin } from "@/lib/auth";
import { getListing } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit listing" };

export default async function AdminEditListingPage({ params }: PageProps<"/admin/listings/[id]/edit">) {
  await requireAdmin();
  const listing = await getListing((await params).id);
  if (!listing) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <Link href="/admin?tab=listings" className="text-sm text-muted-foreground hover:underline">
        {"Back to admin"}
      </Link>
      <h1 className="text-balance text-3xl font-extrabold">{`Edit: ${listing.title}`}</h1>
      <div className="rounded-lg border border-border bg-card p-6">
        <ListingForm action={updateListing} listing={listing} admin />
      </div>
    </div>
  );
}
