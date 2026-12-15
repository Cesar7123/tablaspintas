import { Skeleton } from "@/components/ui/skeleton";

export function SectionSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <section className="section" aria-hidden="true">
      <header className="section-header">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-12 w-2/3" />
        <Skeleton className="mt-4 h-5 w-1/2" />
      </header>
      <CardSkeletonGrid count={cards} />
    </section>
  );
}

export function CardSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 md:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-72 w-full" />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <section className="hero hero-variant-default" aria-busy="true" aria-label="Cargando inicio">
      <div className="hero-copy">
        <Skeleton className="h-16 w-3/4 max-w-xl" />
        <Skeleton className="mt-6 h-6 w-1/2 max-w-md" />
        <Skeleton className="mt-6 h-20 w-full max-w-2xl" />
      </div>
    </section>
  );
}

export function CatalogHeaderSkeleton() {
  return (
    <header className="interior-hero" aria-busy="true" aria-label="Cargando encabezado">
      <Skeleton className="mx-auto h-4 w-32" />
      <Skeleton className="mx-auto mt-4 h-12 w-2/3" />
      <Skeleton className="mx-auto mt-4 h-5 w-1/2" />
    </header>
  );
}
