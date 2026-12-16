import type { Metadata } from "next";
import Link from "next/link";
import { markRead } from "@/app/actions/messages";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getListing, getUser, messagesFor } from "@/lib/queries";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: PageProps<"/inbox">) {
  const user = await requireUser();
  const { tab } = await searchParams;
  const showSent = tab === "sent";
  const { received, sent } = messagesFor(user.id);
  const messages = showSent ? sent : received;
  const messageDetails = await Promise.all(
    messages.map(async (message) => ({
      message,
      listing: await getListing(message.listingId),
      other: await getUser(showSent ? message.toUserId : message.fromUserId),
    })),
  );
  const unread = received.filter((m) => !m.readAt).length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Inbox</h1>
        {!showSent && unread > 0 && (
          <form action={markRead}>
            <input type="hidden" name="id" value="all" />
            <button type="submit" className="btn-outline">
              Mark all as read
            </button>
          </form>
        )}
      </div>

      <nav aria-label="Inbox folders" className="flex gap-1 border-b border-border">
        {[
          { href: "/inbox", label: `Received${unread ? ` (${unread} new)` : ""}`, active: !showSent },
          { href: "/inbox?tab=sent", label: "Sent", active: showSent },
        ].map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.active ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${t.active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {messages.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
          {showSent ? "You haven't sent any messages yet." : "No messages yet. Enquiries about your listings will appear here."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {messageDetails.map(({ message: m, listing, other }) => {
            const isUnread = !showSent && !m.readAt;
            return (
              <li
                key={m.id}
                className={`flex flex-col gap-2 rounded-lg border bg-card p-4 ${isUnread ? "border-primary" : "border-border"}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p>
                    <span className="font-semibold">{showSent ? `To ${other?.name ?? "owner"}` : (other?.name ?? "Someone")}</span>
                    {listing && (
                      <>
                        {" about "}
                        <Link href={`/listings/${listing.id}`} className="text-primary underline">
                          {listing.title}
                        </Link>
                      </>
                    )}
                  </p>
                  <time className="text-xs text-muted-foreground" dateTime={new Date(m.createdAt).toISOString()}>
                    {formatDateTime(m.createdAt)}
                  </time>
                </div>
                <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {!showSent && other && (
                    <>
                      <a href={`mailto:${other.email}`} className="font-medium text-primary underline">
                        Reply by email
                      </a>
                      <a href={`tel:${other.phone}`} className="font-medium text-primary underline">
                        {`Call ${other.phone}`}
                      </a>
                    </>
                  )}
                  {isUnread ? (
                    <form action={markRead} className="ml-auto">
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className="text-xs font-semibold text-muted-foreground underline">
                        Mark as read
                      </button>
                    </form>
                  ) : (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {m.readAt ? `Read ${formatDateTime(m.readAt)}` : "Not read yet"}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
