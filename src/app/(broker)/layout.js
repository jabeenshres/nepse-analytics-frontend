import BrokerNav from "@/components/BrokerNav/BrokerNav";

export default function BrokerLayout({ children }) {
  return (
    <div className="space-y-4">
      <BrokerNav />
      {children}
    </div>
  );
}
