import type { Metadata } from "next";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { SearchForm } from "@/components/search-form";
import { categoryLabel } from "@/lib/constants";
import { searchListings, type SearchParams } from "@/lib/queries";

export const metadata: Metadata = { title: "Browse listings" };

function pick(v: string | string[] | undefined) {
  return typeof v === "string" ? v : undefined;
}

export default async function ListingsPage({ searchParams }: PageProps<"/listings">) {
  const sp = await searchParams;
  const params: SearchParams = {
    q: pick(sp.q),
    county: pick(sp.county),
    category: pick(sp.category),
    min: pick(sp.min),
    max: pick(sp.max),
  };
  const results = await searchListings(params);
  const heading = params.category ? categoryLabel(params.category) : "All listings";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold">
          {heading}
          {params.county ? ` in ${params.county}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {results.length} {results.length === 1 ? "listing" : "listings"} available
        </p>
      </div>
      <SearchForm defaults={params} compact />
      {results.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-16 text-center">
          <p className="font-heading text-lg font-bold">No listings match your search</p>
          <p className="text-sm text-muted-foreground">Try another county, a wider price range, or fewer keywords.</p>
          <Link href="/listings" className="btn-outline">
            Clear filters
          </Link>
        </div>
      )}
    </div>
  );
}
