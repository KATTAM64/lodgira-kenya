import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <p className="text-muted-foreground">This page or listing may have been removed.</p>
      <Link href="/listings" className="btn-primary">
        Browse listings
      </Link>
    </div>
  );
}
