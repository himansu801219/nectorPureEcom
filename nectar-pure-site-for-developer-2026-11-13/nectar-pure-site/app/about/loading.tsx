import { Skeleton } from "@/components/ui/Skeleton";

export default function AboutLoading() {
  return (
    <section className="bg-cream pb-24 pt-[calc(var(--header-h)+3rem)]">
      <div className="container-x max-w-4xl space-y-8">
        <div>
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="mt-3 h-10 w-64" />
        </div>
        <div className="grid items-center gap-12 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
            <Skeleton className="h-5 w-4/5" />
            <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm space-y-3">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
          <div className="flex justify-center md:col-span-5">
            <Skeleton variant="pouch" className="w-[min(65vw,300px)]" />
          </div>
        </div>
      </div>
    </section>
  );
}
