import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <section className="container-x py-20" dir="ltr" lang="en">
      <LoginForm />
      {process.env.NODE_ENV !== "production" && !process.env.ADMIN_EMAIL && (
        <p className="mx-auto mt-4 max-w-sm text-center text-xs text-muted">Local demo only: admin@nuzha.local / nuzha-demo-admin. In production set ADMIN_EMAIL and ADMIN_PASSWORD.</p>
      )}
    </section>
  );
}
