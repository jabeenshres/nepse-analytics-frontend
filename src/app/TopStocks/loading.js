import PageSkeleton from "@/components/ui/PageSkeleton";

export default function TopStocksLoading() {
  return <PageSkeleton header filters={1} cards={6} />;
}
