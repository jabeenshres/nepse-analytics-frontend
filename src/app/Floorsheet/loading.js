import PageSkeleton from "@/components/ui/PageSkeleton";

export default function FloorsheetLoading() {
  return <PageSkeleton header filters={1} stats={4} table rows={8} columns={7} />;
}
