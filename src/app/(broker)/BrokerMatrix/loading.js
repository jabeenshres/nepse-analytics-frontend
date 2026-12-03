import PageSkeleton from "@/components/ui/PageSkeleton";

export default function Loading() {
  return <PageSkeleton header filters={1} table rows={10} columns={10} />;
}
