export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {subtitle && <div className="text-pretty text-sm leading-relaxed text-muted-foreground">{subtitle}</div>}
      </div>
      <div className="rounded-lg border border-border bg-card p-6">{children}</div>
    </div>
  );
}
