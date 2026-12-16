import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/queries";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const unread = user ? await unreadCount(user.id) : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-heading text-xl font-bold text-primary">
          <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            L
          </span>
          Lodgira
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-1 text-sm">
          <Link href="/listings" className="rounded-lg px-3 py-2 font-medium hover:bg-muted">
            Browse
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" className="rounded-lg px-3 py-2 font-medium hover:bg-muted">
                My listings
              </Link>
              <Link href="/inbox" className="flex items-center gap-1.5 rounded-lg px-3 py-2 font-medium hover:bg-muted">
                Inbox
                {unread > 0 && (
                  <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">
                    {unread}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="rounded-lg px-3 py-2 font-medium hover:bg-muted">
                  Admin
                </Link>
              )}
              <Link href="/dashboard/new" className="btn-primary ml-1">
                Post a listing
              </Link>
              <form action={logout}>
                <button type="submit" className="rounded-lg px-3 py-2 font-medium text-muted-foreground hover:bg-muted">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 font-medium hover:bg-muted">
                Log in
              </Link>
              <Link href="/register" className="btn-primary ml-1">
                List your property
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
