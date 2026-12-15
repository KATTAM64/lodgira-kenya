import { ImageOff } from "lucide-react";

export function PhotoPlaceholder() {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
      <ImageOff className="size-6" aria-hidden />
      <span className="text-xs">No photos yet</span>
    </div>
  );
}
