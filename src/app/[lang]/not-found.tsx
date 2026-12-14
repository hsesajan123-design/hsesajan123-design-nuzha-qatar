import Link from "next/link";
import { Artwork } from "@/components/Artwork";

export default function NotFound() {
  return (
    <section className="container-x grid items-center gap-8 py-20 md:grid-cols-2">
      <div>
        <p className="eyebrow mb-2">404</p>
        <h1 className="text-5xl font-semibold text-date-700">Page not found · الصفحة غير موجودة</h1>
        <p className="mt-3 text-muted">The page you&apos;re looking for doesn&apos;t exist. · الصفحة التي تبحث عنها غير موجودة.</p>
        <div className="mt-6 flex gap-3"><Link href="/en" className="btn-primary">Home</Link><Link href="/ar" className="btn-ghost">الرئيسية</Link></div>
      </div>
      <Artwork kind="desert" className="aspect-[4/3] w-full rounded-2xl" />
    </section>
  );
}
