import PageSkeleton from "@/components/ui/PageSkeleton";

export default function Loading() {
  return <PageSkeleton header filters={1} stats={4} table rows={8} columns={4} />;
}
