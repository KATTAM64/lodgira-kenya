import { BedDouble, MapPin } from "lucide-react";
import Link from "next/link";
import { categoryLabel } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/store";
import { PhotoPlaceholder } from "./photo-placeholder";

export function ListingCard({ listing }: { listing: Listing }) {
  const cover = listing.photos[0];
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card">
      <Link href={`/listings/${listing.id}`} className="flex flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={listing.title}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <PhotoPlaceholder />
          )}
          <span className="absolute left-3 top-3 rounded-md bg-card/95 px-2 py-1 text-xs font-semibold text-foreground">
            {categoryLabel(listing.category)}
          </span>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <h3 className="text-pretty text-base font-semibold leading-snug group-hover:underline">{listing.title}</h3>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0" aria-hidden />
            {[listing.area, listing.town, listing.county].filter(Boolean).join(", ")}
          </p>
          <div className="flex items-center justify-between gap-2 pt-1">
            <p className="font-heading text-lg font-bold text-primary">{formatPrice(listing.price, listing.pricePeriod)}</p>
            {listing.bedrooms != null && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <BedDouble className="size-4" aria-hidden />
                {listing.bedrooms === 0 ? "Studio" : `${listing.bedrooms} bd`}
              </p>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
