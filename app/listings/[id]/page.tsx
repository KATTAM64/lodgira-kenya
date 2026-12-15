import { MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageForm } from "@/components/message-form";
import { PhotoGallery } from "@/components/photo-gallery";
import { StatusBadge } from "@/components/status-badge";
import { getCurrentUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/constants";
import { formatDate, formatPrice, whatsappLink } from "@/lib/format";
import { getListing, getUser } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const listing = getListing((await params).id);
  if (!listing || listing.status !== "approved") return { title: "Listing" };
  return { title: listing.title, description: listing.description.slice(0, 160) };
}

export default async function ListingPage({ params }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const listing = getListing(id);
  const viewer = await getCurrentUser();
  const isOwner = viewer?.id === listing?.ownerId;
  const isAdmin = viewer?.role === "admin";
  if (!listing || (listing.status !== "approved" && !isOwner && !isAdmin)) notFound();

  const owner = getUser(listing.ownerId);
  const details = [
    ["Property type", listing.propertyType],
    ["Bedrooms", listing.bedrooms == null ? "" : listing.bedrooms === 0 ? "Studio" : String(listing.bedrooms)],
    ["Bathrooms", listing.bathrooms == null ? "" : String(listing.bathrooms)],
    ["Size", listing.size],
    ["Deposit", listing.deposit],
    ["Payment", listing.paymentMethod],
    ["Address", listing.address],
  ].filter(([, v]) => v);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/listings" className="hover:underline">
          Listings
        </Link>
        {" / "}
        <Link href={`/listings?category=${listing.category}`} className="hover:underline">
          {categoryLabel(listing.category)}
        </Link>
      </nav>

      {listing.status !== "approved" && (
        <p role="status" className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          {"Only you can see this listing. Status: "}
          <strong className="capitalize">{listing.status}</strong>
          {listing.status === "pending" ? ". An admin will review it shortly." : "."}
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <PhotoGallery photos={listing.photos} title={listing.title} />
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-accent">{categoryLabel(listing.category)}</span>
              {listing.availability === "rented" && <StatusBadge value="rented" />}
            </div>
            <h1 className="text-balance text-3xl font-extrabold">{listing.title}</h1>
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {[listing.area, listing.town, `${listing.county} County`].filter(Boolean).join(", ")}
            </p>
          </div>
          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-bold">About this place</h2>
            <p className="whitespace-pre-line leading-relaxed">{listing.description}</p>
          </section>
          {details.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">Details</h2>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-border bg-card p-4 md:grid-cols-3">
                {details.map(([k, v]) => (
                  <div key={k} className="flex flex-col">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {listing.amenities.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold">Amenities</h2>
              <ul className="flex flex-wrap gap-2">
                {listing.amenities.map((a) => (
                  <li key={a} className="rounded-full bg-muted px-3 py-1 text-sm">
                    {a}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {listing.conditions && (
            <section className="flex flex-col gap-2">
              <h2 className="text-lg font-bold">Conditions</h2>
              <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{listing.conditions}</p>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
            <p className="font-heading text-3xl font-extrabold text-primary">{formatPrice(listing.price, listing.pricePeriod)}</p>
            <p className="text-sm text-muted-foreground">
              {`Listed by ${owner?.name ?? "owner"} on ${formatDate(listing.createdAt)}`}
            </p>
            <a href={`tel:${listing.contactPhone}`} className="btn-primary">
              <Phone className="size-4" aria-hidden />
              {`Call ${listing.contactPhone}`}
            </a>
            {listing.whatsapp && (
              <a
                href={whatsappLink(listing.whatsapp, `Hi, I saw "${listing.title}" on Lodgira. Is it still available?`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-accent"
              >
                <MessageCircle className="size-4" aria-hidden />
                WhatsApp
              </a>
            )}
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            {isOwner ? (
              <p className="text-sm text-muted-foreground">
                {"This is your listing. Messages from interested people appear in your "}
                <Link href="/inbox" className="font-semibold text-primary underline">
                  inbox
                </Link>
                .
              </p>
            ) : viewer?.verified ? (
              <MessageForm listingId={listing.id} />
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  {viewer ? "Verify your account to message the owner." : "Log in to send the owner a private message."}
                </p>
                <Link href={viewer ? "/verify" : `/login?next=/listings/${listing.id}`} className="btn-outline">
                  {viewer ? "Verify account" : "Log in to message"}
                </Link>
              </div>
            )}
          </div>
          {isAdmin && (
            <Link href={`/admin/listings/${listing.id}/edit`} className="btn-outline">
              Edit as admin
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
