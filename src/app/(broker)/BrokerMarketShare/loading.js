import PageSkeleton from "@/components/ui/PageSkeleton";

export default function Loading() {
  return <PageSkeleton header filters={1} cards={1} table rows={8} columns={4} />;
}
