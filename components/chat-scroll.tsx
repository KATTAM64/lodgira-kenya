"use client";

import { useEffect, useRef } from "react";

export function ChatScroll({
  children,
  messageCount,
}: {
  children: React.ReactNode;
  messageCount: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messageCount]);

  return (
    <div ref={containerRef} className="flex flex-1 flex-col gap-3 overflow-y-auto bg-muted/20 p-4">
      {children}
    </div>
  );
}
