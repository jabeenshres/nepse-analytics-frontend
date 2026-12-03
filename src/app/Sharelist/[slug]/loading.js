import PageSkeleton from "@/components/ui/PageSkeleton";

export default function StockDetailLoading() {
  return <PageSkeleton header stats={4} filters={1} table rows={6} columns={7} />;
}
