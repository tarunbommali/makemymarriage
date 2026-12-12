import { ReceiptIndianRupee } from "lucide-react";
import { ComingSoon } from "@/components/workspace/coming-soon";

export const metadata = { title: "Expenses · Make My Marriage", robots: { index: false } };

export default function ExpensesPage() {
  return (
    <ComingSoon title="Expenses" icon={ReceiptIndianRupee}
      description="You’ll be able to record wedding expenses in rupees, link payments to vendors, and see what you’ve spent." />
  );
}
