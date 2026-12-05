import { Skeleton } from "@/components/ui/Skeleton";

export default function ContactLoading() {
  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-4xl space-y-8">
        <div>
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="mt-3 h-10 w-48" />
          <Skeleton className="mt-2 h-5 w-72" />
        </div>
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-4 md:col-span-7">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-12 w-32 rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
