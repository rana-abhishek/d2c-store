import type { Metadata } from "next";
import { PhotoBanner, PhotoCredits } from "@/components/info/photo-banner";
import credits from "../../../public/info/credits.json";

export const metadata: Metadata = {
  title: "Ingredients",
  description: "What we cook with, and where you will find it.",
  robots: { index: false, follow: false },
};

const items = [
  ["Raw mango", "Sour and firm. The base of our first pickle.", "Raw Mango Pickle"],
  ["Mustard oil", "Sharp and warm. It carries the spice and helps the pickle keep.", "Raw Mango, Stuffed Red Chilli and Garlic pickles"],
  ["Red chilli", "Heat and colour, used whole or ground.", "Stuffed Red Chilli Pickle"],
  ["Fenugreek", "Slightly bitter, to balance salt and oil.", "Raw Mango Pickle"],
  ["Tamarind", "Deep, fruity sourness.", "Tamarind & Date Chutney"],
  ["Turmeric", "Earthy, golden and gentle.", "Ground Turmeric"],
] as const;

export default function Page() {
  const { name, author, url } = credits.spices;
  return (
    <>
      <PhotoBanner
        title="Ingredients"
        lead="Everything we cook with, and where you will find it."
        src="/info/spices.jpg"
      />
      <div className="mx-auto max-w-[1200px] px-gutter py-12 lg:px-gutter-lg lg:py-20">
        <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([title, text, where]) => (
            <li key={title} className="border-t border-rule pt-5">
              <h2 className="text-[length:var(--text-h3)]">{title}</h2>
              <p className="mt-1.5">{text}</p>
              <p className="mt-2 text-small font-semibold text-muted">Found in: {where}</p>
            </li>
          ))}
        </ul>
        <p className="mt-10 rounded-lg bg-blush p-5">
          <strong className="font-semibold">Allergies:</strong> Raw Mango, Stuffed Red Chilli and Garlic pickles contain
          mustard, and Masala Peanuts contain peanuts. Every product is made in a kitchen that also handles mustard,
          sesame and peanuts. Each product page lists its full ingredients and allergens.
        </p>
        <PhotoCredits credits={[{ name, author, url }]} />
      </div>
    </>
  );
}
