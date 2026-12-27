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
        { heading: "Pickles", body: <p>Use a clean, dry spoon every time. Keep the pieces covered with oil, and store opened jars in the fridge. Check the label for the best-before date.</p> },
        { heading: "Chutneys", body: <p>Refrigerate after opening and finish it soon. Check the label for the best-before date.</p> },
        { heading: "Spices", body: <p>Keep the tin closed, away from sunlight and steam. See each tin for its best-before date.</p> },
        { heading: "Snacks", body: <p>Seal the pouch after opening and finish it soon. Check the pack for the best-before date.</p> },
      ]}
    />
  );
}
