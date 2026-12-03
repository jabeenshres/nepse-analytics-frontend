import PageSkeleton from "@/components/ui/PageSkeleton";

export default function HomeLoading() {
  return <PageSkeleton header stats={4} filters={0} cards={6} />;
}
