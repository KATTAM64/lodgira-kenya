export function formatPrice(price: number, period: "month" | "night") {
  return `KES ${price.toLocaleString("en-KE")} / ${period}`;
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(ts: number) {
  return new Date(ts).toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function whatsappLink(number: string, text: string) {
  const digits = number.replace(/\D/g, "").replace(/^0/, "254");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
