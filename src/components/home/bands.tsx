import Image from "next/image";
import Link from "next/link";
import { PackArt } from "@/components/product/pack-art";
import thali from "../../../public/home/thali.jpg";

const pill = "inline-flex min-h-12 items-center rounded-pill bg-saffron px-7 text-lg font-semibold text-plum hover:brightness-95";

/** Gift box band. /gift-box is built in stage 3 and gives a 404 until then. */
export function GiftBand() {
  return (
    <section aria-labelledby="home-gift" className="mt-20 grid bg-plum text-white lg:mt-32 lg:grid-cols-2">
      <div className="px-gutter py-16 lg:px-gutter-lg lg:py-[6.5rem]">
        <h2 id="home-gift" className="text-h2 leading-[1.1] lg:text-h2-lg">
          A gift box you fill yourself
        </h2>
        <p className="mt-5 max-w-[27.5rem] text-[1.1875rem]">Choose a box of three, four or six. Add the jars they love and a note in your own words.</p>
        <Link href="/gift-box" className={`${pill} mt-8`}>
          Build a gift box
        </Link>
      </div>
      <div aria-hidden="true" className="flex items-end justify-center gap-1.5 bg-saffron px-4 pb-14 pt-16 lg:px-8">
        {["mango:jar:b:#2E6B3A", "chilli:jar:b:#C2301C", "sweet:squat:b:#D9821A"].map((art) => (
          <PackArt key={art} art={art} className="h-auto w-28 lg:w-[10.375rem]" />
        ))}
      </div>
    </section>
  );
}

/** Story section, links to /our-kitchen. */
export function Story() {
  return (
    <section aria-labelledby="home-story" className="grid items-center gap-9 px-gutter py-20 lg:grid-cols-[25rem_1fr] lg:gap-[6.875rem] lg:px-gutter-lg lg:py-32">
      <div className="relative aspect-[4/3] overflow-hidden lg:aspect-[4/5]">
        <Image src={thali} alt="A thali with pickle, chutney and flatbread" fill sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" />
      </div>
      <div>
        <h2 id="home-story" className="text-h2 leading-[1.1] lg:text-h2-lg">
          Made in small batches
        </h2>
        <p className="mt-6 font-display text-[1.9375rem] leading-[1.28] lg:text-[2.875rem]">
          Mangoes cut within a day of picking, cured in mustard oil, jarred by hand.
        </p>
        <Link href="/our-kitchen" className="mt-6 inline-flex min-h-11 items-center underline underline-offset-[5px]">
          Visit our kitchen
        </Link>
      </div>
    </section>
  );
}
