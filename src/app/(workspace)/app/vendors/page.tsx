import { Store } from "lucide-react";
import { ComingSoon } from "@/components/workspace/coming-soon";

export const metadata = { title: "Vendors · Make My Marriage", robots: { index: false } };

export default function VendorsPage() {
  return (
    <ComingSoon title="Vendors" icon={Store}
      description="You’ll be able to keep your wedding vendor contacts, agreed costs, and balances due in one place." />
  );
}
