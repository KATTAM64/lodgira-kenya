import type { Availability, ListingStatus } from "@/lib/store";

const styles: Record<ListingStatus | Availability, string> = {
  pending: "bg-accent/20 text-foreground",
  approved: "bg-primary/10 text-primary",
  rejected: "bg-destructive/10 text-destructive",
  available: "bg-primary/10 text-primary",
  rented: "bg-muted text-muted-foreground",
};

export function StatusBadge({ value }: { value: ListingStatus | Availability }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${styles[value]}`}>{value}</span>
  );
}
