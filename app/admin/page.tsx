import type { Metadata } from "next";
import Link from "next/link";
import { markVerified, toggleSuspend } from "@/app/actions/admin";
import { deleteListing, setListingStatus } from "@/app/actions/listings";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { categoryLabel } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/format";
import { allListings, allUsers, getUser, stats } from "@/lib/queries";
import type { Listing } from "@/lib/store";

export const metadata: Metadata = { title: "Admin" };

const TABS = [
  { key: "pending", label: "Pending review" },
  { key: "listings", label: "All listings" },
  { key: "users", label: "Users" },
] as const;

function ListingRow({ listing, review }: { listing: Listing; review?: boolean }) {
  const owner = getUser(listing.ownerId);
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 md:flex-row md:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={listing.status} />
          <StatusBadge value={listing.availability} />
          <span className="text-xs text-muted-foreground">{categoryLabel(listing.category)}</span>
        </div>
        <Link href={`/listings/${listing.id}`} className="font-semibold hover:underline">
          {listing.title}
        </Link>
        <p className="text-sm text-muted-foreground">
          {`${listing.town}, ${listing.county} · ${formatPrice(listing.price, listing.pricePeriod)} · by ${owner?.name ?? "unknown"} · ${formatDate(listing.createdAt)}`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {review && (
          <>
            <form action={setListingStatus}>
              <input type="hidden" name="id" value={listing.id} />
              <input type="hidden" name="status" value="approved" />
              <button type="submit" className="btn-primary">
                Approve
              </button>
            </form>
            <form action={setListingStatus}>
              <input type="hidden" name="id" value={listing.id} />
              <input type="hidden" name="status" value="rejected" />
              <button type="submit" className="btn-danger">
                Reject
              </button>
            </form>
          </>
        )}
        <Link href={`/admin/listings/${listing.id}/edit`} className="btn-outline">
          Edit
        </Link>
        {!review && (
          <form action={deleteListing}>
            <input type="hidden" name="id" value={listing.id} />
            <ConfirmButton message={`Delete "${listing.title}"?`}>Delete</ConfirmButton>
          </form>
        )}
      </div>
    </li>
  );
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const { tab: rawTab } = await searchParams;
  const tab = TABS.some((t) => t.key === rawTab) ? (rawTab as (typeof TABS)[number]["key"]) : "pending";
  const s = stats();
  const listings = allListings();
  const pending = listings.filter((l) => l.status === "pending");

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-extrabold">Admin</h1>

      <dl className="grid grid-cols-3 gap-3">
        {[
          ["Users", s.users],
          ["Listings", s.listings],
          ["Pending", s.pending],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-heading text-3xl font-extrabold text-primary">{value}</dd>
          </div>
        ))}
      </dl>

      <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-2 px-4 py-2 text-sm font-semibold ${tab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
            {t.key === "pending" && s.pending > 0 ? ` (${s.pending})` : ""}
          </Link>
        ))}
      </nav>

      {tab === "pending" &&
        (pending.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
            Nothing waiting for review.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((l) => (
              <ListingRow key={l.id} listing={l} review />
            ))}
          </ul>
        ))}

      {tab === "listings" && (
        <ul className="flex flex-col gap-3">
          {listings.map((l) => (
            <ListingRow key={l.id} listing={l} />
          ))}
        </ul>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Name
                </th>
                <th scope="col" className="px-4 py-3">
                  Contact
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {allUsers().map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{`${u.role} · joined ${formatDate(u.createdAt)}`}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{u.email}</p>
                    <p className="text-xs text-muted-foreground">{u.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${u.verified ? "bg-primary/10 text-primary" : "bg-accent/20"}`}
                      >
                        {u.verified ? "Verified" : "Unverified"}
                      </span>
                      {u.suspended && (
                        <span className="rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                          Suspended
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {!u.verified && (
                        <form action={markVerified}>
                          <input type="hidden" name="id" value={u.id} />
                          <button type="submit" className="btn-outline px-3 py-1.5 text-xs">
                            Verify
                          </button>
                        </form>
                      )}
                      {u.role !== "admin" && (
                        <form action={toggleSuspend}>
                          <input type="hidden" name="id" value={u.id} />
                          <button type="submit" className={`${u.suspended ? "btn-outline" : "btn-danger"} px-3 py-1.5 text-xs`}>
                            {u.suspended ? "Unsuspend" : "Suspend"}
                          </button>
                        </form>
                      )}
                      <Link href={`/admin/users/${u.id}`} className="btn-outline px-3 py-1.5 text-xs">
                        Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
