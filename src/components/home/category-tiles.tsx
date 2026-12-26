import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import chilli from "../../../public/home/chilli.jpg";
import cutmango from "../../../public/home/cutmango.jpg";
import spices from "../../../public/home/spices.jpg";
import { PackArt } from "@/components/product/pack-art";
import type { Category } from "@/server/catalog";

const PHOTOS: Record<string, StaticImageData> = { pickles: chilli, chutneys: cutmango, spices };
const LAYOUT: Record<string, string> = { pickles: "col-span-2 lg:col-span-1 lg:row-span-2", snacks: "lg:col-span-2" };

/** Photo tiles with the Hindi name; a category with no photo gets a saffron tile. Whole tile is the link. */
export function CategoryTiles({ categories }: { categories: Category[] }) {
  if (!categories.length) return null;
  return (
    <section aria-labelledby="home-categories" className="px-gutter pt-20 lg:px-gutter-lg lg:pt-32">
      <h2 id="home-categories" className="sr-only">
        Shop by category
      </h2>
      <ul className="grid auto-rows-[10.625rem] grid-cols-2 gap-2.5 lg:grid-cols-[1.25fr_1fr_1fr] lg:auto-rows-[19.375rem] lg:gap-5">
        {categories.map((c) => {
          const photo = PHOTOS[c.slug];
          return (
            <li key={c.id} className={`relative isolate overflow-hidden ${photo ? "bg-night" : "bg-saffron"} ${LAYOUT[c.slug] ?? ""}`}>
              {photo ? (
                <>
                  <Image src={photo} alt="" fill sizes="(min-width: 1024px) 33vw, 50vw" className="-z-10 object-cover" />
                  <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(30,8,14,.66),rgba(30,8,14,0)_52%)]" />
                </>
              ) : (
                <div aria-hidden="true" className="absolute inset-x-0 top-4 flex justify-center gap-2 lg:top-6 lg:gap-4">
                  <PackArt art="snack:pouch:b:#4A1526" className="h-auto w-[26%] max-w-24 -rotate-3" />
                  <PackArt art="snack:tin:b:#C2301C" className="h-auto w-[26%] max-w-24 rotate-3" />
                </div>
              )}
              <Link
                href={`/shop/${c.slug}`}
                className={`absolute inset-0 flex flex-col justify-end p-4 font-display text-[1.875rem] leading-tight lg:p-6 lg:text-[2.5rem] ${photo ? "text-white" : "text-plum"}`}
              >
                <span>{c.name}</span>
                <span lang="hi" className="text-[1.25rem] lg:text-[1.5rem]">
                  {c.hindiName}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
