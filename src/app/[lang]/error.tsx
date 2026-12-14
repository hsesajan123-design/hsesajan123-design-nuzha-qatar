"use client";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="container-x py-20 text-center">
      <h1 className="text-4xl font-semibold text-date-700">Something went wrong · حدث خطأ ما</h1>
      <p className="mt-3 text-muted">A data provider may be temporarily unavailable. Please try again. · قد يكون أحد مزودي البيانات غير متاح مؤقتاً.</p>
      <button onClick={reset} className="btn-primary mt-6">Try again · حاول مرة أخرى</button>
    </section>
  );
}
