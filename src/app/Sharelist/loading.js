import PageSkeleton from "@/components/ui/PageSkeleton";

export default function SharelistLoading() {
  return <PageSkeleton header filters={2} table rows={10} columns={8} />;
}
