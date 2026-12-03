import PageSkeleton from "@/components/ui/PageSkeleton";

export default function Loading() {
  return <PageSkeleton header filters={1} stats={5} table rows={6} columns={9} />;
}
