import type { Metadata } from "next";
import Link from "next/link";
import { markRead } from "@/app/actions/messages";
import { requireUser } from "@/lib/auth";
import { MessageReplyForm } from "@/components/message-reply-form";
import { ChatScroll } from "@/components/chat-scroll";
import { formatDateTime } from "@/lib/format";
import { getListing, getUser, messagesFor } from "@/lib/queries";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: PageProps<"/inbox">) {
  const user = await requireUser();
  const { thread: selectedThread } = await searchParams;
  const { received, sent } = await messagesFor(user.id);
  const threadsByKey = new Map<
    string,
    { listingId: string; otherUserId: string; messages: typeof received }
  >();

  for (const message of [...received, ...sent]) {
    const otherUserId = message.fromUserId === user.id ? message.toUserId : message.fromUserId;
    const key = `${message.listingId}.${otherUserId}`;
    const thread = threadsByKey.get(key) ?? {
      listingId: message.listingId,
      otherUserId,
      messages: [],
    };
    thread.messages.push(message);
    threadsByKey.set(key, thread);
  }

  const threads = await Promise.all(
    [...threadsByKey.entries()].map(async ([key, thread]) => {
      const listing = await getListing(thread.listingId);
      const other = await getUser(thread.otherUserId);
      const messages = thread.messages.sort((a, b) => a.createdAt - b.createdAt);
      const latest = messages[messages.length - 1];
      return {
        key,
        listing,
        other,
        messages,
        latest,
        unread: messages.filter((message) => message.toUserId === user.id && !message.readAt).length,
      };
    }),
  );
  threads.sort((a, b) => b.latest.createdAt - a.latest.createdAt);
  const activeThread = threads.find((thread) => thread.key === selectedThread);
  const unreadTotal = threads.reduce((total, thread) => total + thread.unread, 0);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your conversations stay saved in Lodgira.</p>
        </div>
        {unreadTotal > 0 && (
          <span className="text-sm text-muted-foreground">{unreadTotal} unread</span>
        )}
      </div>

      <div className="grid min-h-[520px] overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[300px_minmax(0,1fr)]">
        <aside className={`${activeThread ? "hidden md:flex" : "flex"} min-h-0 flex-col border-r border-border`}>
          <h2 className="border-b border-border px-4 py-3 font-semibold">Chats</h2>
          {threads.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No conversations yet. Message a listing owner to start a chat.</p>
          ) : (
            <ul className="flex-1 overflow-y-auto">
              {threads.map((thread) => (
                <li key={thread.key}>
                  <Link
                    href={`/inbox?thread=${encodeURIComponent(thread.key)}`}
                    aria-current={activeThread?.key === thread.key ? "page" : undefined}
                    className={`flex flex-col gap-1 border-b border-border px-4 py-3 hover:bg-muted/60 ${activeThread?.key === thread.key ? "bg-muted" : ""}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold">{thread.other?.name ?? "Lodgira user"}</span>
                      <time className="shrink-0 text-xs text-muted-foreground" dateTime={new Date(thread.latest.createdAt).toISOString()}>
                        {formatDateTime(thread.latest.createdAt)}
                      </time>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {thread.listing?.title ?? "Listing no longer available"}
                    </span>
                    <span className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate text-muted-foreground">
                        {thread.latest.fromUserId === user.id ? "You: " : ""}
                        {thread.latest.body}
                      </span>
                      {thread.unread > 0 && (
                        <span className="rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">
                          {thread.unread}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className={`${activeThread ? "flex" : "hidden md:flex"} min-w-0 flex-col`}>
          {activeThread ? (
            <>
              <header className="flex items-center gap-3 border-b border-border px-4 py-3">
                <Link href="/inbox" className="text-sm font-medium text-primary md:hidden">
                  Back
                </Link>
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{activeThread.other?.name ?? "Lodgira user"}</h2>
                  <p className="truncate text-xs text-muted-foreground">
                    {activeThread.listing ? (
                      <Link href={`/listings/${activeThread.listing.id}`} className="hover:underline">
                        {activeThread.listing.title}
                      </Link>
                    ) : (
                      "Listing no longer available"
                    )}
                  </p>
                </div>
              </header>

              <ChatScroll messageCount={activeThread.messages.length}>
                {activeThread.messages.map((message) => {
                  const isOwn = message.fromUserId === user.id;
                  return (
                    <div key={message.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] rounded-2xl px-4 py-2 ${isOwn ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-card"}`}>
                        <p className="whitespace-pre-line break-words leading-relaxed">{message.body}</p>
                        <div className={`mt-1 flex items-center justify-end gap-2 text-[11px] ${isOwn ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                          <time dateTime={new Date(message.createdAt).toISOString()}>{formatDateTime(message.createdAt)}</time>
                          {isOwn && <span>{message.readAt ? "Read" : "Sent"}</span>}
                          {!isOwn && !message.readAt && (
                            <form action={markRead}>
                              <input type="hidden" name="id" value={message.id} />
                              <button type="submit" className="underline">Mark read</button>
                            </form>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </ChatScroll>
              <div className="border-t border-border p-4">
                <MessageReplyForm messageId={activeThread.latest.id} />
              </div>
            </>
          ) : (
            <div className="hidden flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground md:flex">
              Choose a chat to view the conversation.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
