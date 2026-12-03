import PageSkeleton from "@/components/ui/PageSkeleton";

export default function ScreenerLoading() {
  return <PageSkeleton header filters={2} table rows={8} columns={8} />;
}
