import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { CATEGORIES, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_DISPLAY } from "@/lib/constants";
import { SearchForm } from "@/components/search-form";
import { searchListings } from "@/lib/queries";

export default async function HomePage() {
  const latest = (await searchListings({})).slice(0, 6);

  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-16">
          <div className="flex flex-col gap-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-accent">All 47 counties</p>
            <h1 className="text-balance text-4xl font-extrabold leading-tight md:text-5xl">
              Find a place to live, stay or trade anywhere in Kenya.
            </h1>
            <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
              Houses, rentals, BnBs, hotels, shops, restaurants and commercial premises. Talk to owners directly by call,
              WhatsApp or message.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/listings" className="btn-primary">
                Browse listings
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/dashboard/new" className="btn-outline">
                List your property
              </Link>
            </div>
          </div>
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/seed/naivasha-hotel.png"
              alt="Lakeside hotel cottages in Naivasha"
              className="aspect-[4/3] w-full rounded-lg object-cover"
            />
            <div className="absolute -bottom-4 left-4 rounded-lg border border-border bg-card px-4 py-3 shadow-sm">
              <p className="text-xs text-muted-foreground">Every listing is</p>
              <p className="font-heading font-bold text-primary">reviewed before it goes live</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10">
        <SearchForm />

        <section aria-labelledby="categories-heading" className="flex flex-col gap-4">
          <h2 id="categories-heading" className="text-2xl font-bold">
            Browse by category
          </h2>
          <ul className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.value}>
                <Link
                  href={`/listings?category=${c.value}`}
                  className="inline-flex rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary hover:text-primary"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="latest-heading" className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <h2 id="latest-heading" className="text-2xl font-bold">
              Latest listings
            </h2>
            <Link href="/listings" className="text-sm font-semibold text-primary underline">
              See all
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>

        <section
          aria-labelledby="contact-heading"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-1">
            <h2 id="contact-heading" className="text-2xl font-bold">
              Contact us
            </h2>
            <p className="text-sm text-muted-foreground">Questions about Lodgira? Get in touch.</p>
          </div>
          <div className="flex flex-col gap-2 text-sm sm:items-end">
            <a className="font-semibold text-primary underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            <a className="font-semibold text-primary underline" href={`tel:${SUPPORT_PHONE}`}>
              {SUPPORT_PHONE_DISPLAY}
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
