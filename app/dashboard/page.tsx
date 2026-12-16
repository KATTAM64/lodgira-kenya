import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteListing, toggleAvailability } from "@/app/actions/listings";
import { ConfirmButton } from "@/components/confirm-button";
import { PhotoPlaceholder } from "@/components/photo-placeholder";
import { StatusBadge } from "@/components/status-badge";
import { requireVerifiedUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import { listingsByOwner } from "@/lib/queries";

export const metadata: Metadata = { title: "My listings" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireVerifiedUser();
  const { created } = await searchParams;
  const listings = listingsByOwner(user.id);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold">My listings</h1>
          <p className="text-sm text-muted-foreground">{`Signed in as ${user.name}`}</p>
        </div>
        <Link href="/dashboard/new" className="btn-primary">
          <Plus className="size-4" aria-hidden />
          New listing
        </Link>
      </div>

      {created && (
        <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-primary">
          Your listing was submitted. It will appear in search once an admin approves it.
        </p>
      )}

      {listings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-16 text-center">
          <p className="font-heading text-lg font-bold">{"You haven't listed anything yet"}</p>
          <p className="text-sm text-muted-foreground">Add your first property. It takes a few minutes.</p>
          <Link href="/dashboard/new" className="btn-primary">
            Create a listing
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {listings.map((l) => (
            <li key={l.id} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
              <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md bg-muted sm:w-32">
                {l.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.photos[0]} alt="" className="size-full object-cover" />
                ) : (
                  <PhotoPlaceholder />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={l.status} />
                  <StatusBadge value={l.availability} />
                  <span className="text-xs text-muted-foreground">{categoryLabel(l.category)}</span>
                </div>
                <Link href={`/listings/${l.id}`} className="truncate font-semibold hover:underline">
                  {l.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {`${l.town}, ${l.county} · ${formatPrice(l.price, l.pricePeriod)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={toggleAvailability}>
                  <input type="hidden" name="id" value={l.id} />
                  <button type="submit" className="btn-outline">
                    {l.availability === "available" ? "Mark rented" : "Mark available"}
                  </button>
                </form>
                <form action={deleteListing}>
                  <input type="hidden" name="id" value={l.id} />
                  <ConfirmButton message={`Delete "${l.title}"? This can't be undone.`}>Delete</ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
