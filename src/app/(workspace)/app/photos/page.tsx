import { Images } from "lucide-react";
import { ComingSoon } from "@/components/workspace/coming-soon";

export const metadata = { title: "Photo Gallery · Make My Marriage", robots: { index: false } };

export default function PhotoGalleryPage() {
  return (
    <ComingSoon title="Photo Gallery" icon={Images}
      description="You’ll be able to browse private ceremony albums and print a Guest Photo QR code that guests can scan to upload photos." />
  );
}
