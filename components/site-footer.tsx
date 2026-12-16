import Link from "next/link";
import { CATEGORIES, SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_DISPLAY } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:flex-row md:justify-between">
        <div className="flex max-w-sm flex-col gap-2">
          <p className="font-heading text-xl font-bold">Lodgira Kenya</p>
          <p className="text-sm leading-relaxed text-primary-foreground/80">
            A Kenya-wide marketplace for homes, stays and business premises. Every listing is reviewed before it goes live.
          </p>
        </div>
        <nav aria-label="Categories" className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Browse</p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-primary-foreground/80">
            {CATEGORIES.map((c) => (
              <li key={c.value}>
                <Link href={`/listings?category=${c.value}`} className="hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-primary-foreground/15 py-4 text-center text-xs text-primary-foreground/70">
        <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:underline">
          Contact: {SUPPORT_EMAIL}
        </a>
        {" · "}
        <a href={`tel:${SUPPORT_PHONE}`} className="hover:underline">
          {SUPPORT_PHONE_DISPLAY}
        </a>
      </div>
    </footer>
  );
}
