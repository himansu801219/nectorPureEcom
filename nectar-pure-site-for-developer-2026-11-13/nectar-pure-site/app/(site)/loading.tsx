import { HeroSkeleton, ProductBuySkeleton } from "@/components/ui/Skeleton";

export default function HomeLoading() {
  return (
    <>
      <HeroSkeleton />
      <ProductBuySkeleton />
    </>
  );
}
