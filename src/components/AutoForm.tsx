"use client";
import { useRef } from "react";

/** GET form that re-submits when any control changes (still works without JS via its submit button). */
export function AutoForm({ action, children, className }: { action: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} action={action} method="get" className={className} onChange={() => ref.current?.requestSubmit()}>
      {children}
    </form>
  );
}
