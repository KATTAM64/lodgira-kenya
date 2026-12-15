import { Search } from "lucide-react";
import { CATEGORIES, COUNTIES } from "@/lib/constants";
import type { SearchParams } from "@/lib/queries";

export function SearchForm({ defaults = {}, compact = false }: { defaults?: SearchParams; compact?: boolean }) {
  return (
    <form
      action="/listings"
      role="search"
      className={`grid gap-3 rounded-lg border border-border bg-card p-4 ${compact ? "md:grid-cols-6" : "md:grid-cols-12"}`}
    >
      <div className={`flex flex-col gap-1.5 ${compact ? "md:col-span-2" : "md:col-span-4"}`}>
        <label htmlFor="q" className="label">
          Keyword
        </label>
        <input id="q" name="q" defaultValue={defaults.q} placeholder="Town, area or title" className="field" />
      </div>
      <div className={`flex flex-col gap-1.5 ${compact ? "" : "md:col-span-3"}`}>
        <label htmlFor="county" className="label">
          County
        </label>
        <select id="county" name="county" defaultValue={defaults.county ?? ""} className="field">
          <option value="">All counties</option>
          {COUNTIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className={`flex flex-col gap-1.5 ${compact ? "" : "md:col-span-3"}`}>
        <label htmlFor="category" className="label">
          Category
        </label>
        <select id="category" name="category" defaultValue={defaults.category ?? ""} className="field">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      {compact && (
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="min" className="label">
              Min KES
            </label>
            <input id="min" name="min" type="number" min={0} inputMode="numeric" defaultValue={defaults.min} className="field" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="max" className="label">
              Max KES
            </label>
            <input id="max" name="max" type="number" min={0} inputMode="numeric" defaultValue={defaults.max} className="field" />
          </div>
        </div>
      )}
      <div className={`flex items-end ${compact ? "" : "md:col-span-2"}`}>
        <button type="submit" className="btn-primary w-full">
          <Search className="size-4" aria-hidden />
          Search
        </button>
      </div>
    </form>
  );
}
