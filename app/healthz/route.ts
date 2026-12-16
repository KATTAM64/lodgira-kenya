export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ ok: true, service: "lodgira-kenya", time: new Date().toISOString() });
}
