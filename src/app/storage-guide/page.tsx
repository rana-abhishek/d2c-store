import type { Metadata } from "next";
import { ProsePage } from "@/components/info/prose-page";

export const metadata: Metadata = { title: "Storage guide", description: "How to keep pickles, chutneys, spices and snacks.", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <ProsePage
      title="Storage guide"
      lead="A little care keeps a jar good to the last spoon."
      current="/storage-guide"
      sections={[
        { heading: "Pickles", body: <p>Use a clean, dry spoon every time. Keep the pieces covered with oil. Unopened jars keep for 12 months, and opened jars for 3 months in the fridge.</p> },
        { heading: "Chutneys", body: <p>Refrigerate after opening and finish within 6 weeks.</p> },
        { heading: "Spices", body: <p>Keep the tin closed, away from sunlight and steam. Best within 12 months of packing; see each tin for its date.</p> },
        { heading: "Snacks", body: <p>Seal the pouch after opening and finish within 2 weeks.</p> },
      ]}
    />
  );
}
