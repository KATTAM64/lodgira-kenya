"use client";

import { useState } from "react";
import { PhotoPlaceholder } from "./photo-placeholder";

export function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);
  if (photos.length === 0)
    return (
      <div className="aspect-[16/10] overflow-hidden rounded-lg bg-muted">
        <PhotoPlaceholder />
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[16/10] overflow-hidden rounded-lg bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[active]} alt={`${title}, photo ${active + 1} of ${photos.length}`} className="size-full object-cover" />
      </div>
      {photos.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto" aria-label="Photos">
          {photos.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={`size-20 overflow-hidden rounded-lg border-2 ${i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
