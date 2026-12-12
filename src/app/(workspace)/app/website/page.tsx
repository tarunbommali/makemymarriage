import { Globe } from "lucide-react";
import { ComingSoon } from "@/components/workspace/coming-soon";

export const metadata = { title: "Wedding Website · Make My Marriage", robots: { index: false } };

export default function WeddingWebsitePage() {
  return (
    <ComingSoon title="Wedding Website" icon={Globe}
      description="You’ll be able to choose a theme, publish your wedding website, and add a YouTube livestream for guests joining from afar." />
  );
}
