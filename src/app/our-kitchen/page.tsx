import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { listNavCategories } from "@/server/catalog";
import { PillLink } from "@/components/info/links";
import { PhotoBanner, PhotoCredits } from "@/components/info/photo-banner";
import credits from "../../../public/info/credits.json";

export const metadata: Metadata = {
  title: "Our kitchen",
  description: "How Kairi Lane cooks with the season.",
  robots: { index: false, follow: false },
};

const used = ["mango", "cutmango", "lemons"] as const;

function Duo({ src, alt, flip, children }: { src: string; alt: string; flip?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16 [&_h2]:text-[length:var(--text-h2)] [&_h2]:leading-tight [&_p]:mt-3 [&_p]:text-lg">
      <Image
        src={src}
        alt={alt}
        width={1024}
        height={683}
        sizes="(min-width: 1024px) 560px, 100vw"
        className={`aspect-[3/2] w-full rounded-lg object-cover ${flip ? "lg:order-2" : ""}`}
      />
      <div>{children}</div>
    </div>
  );
}

export default async function Page() {
  await connection();
  const picklesLive = (await listNavCategories()).some((c) => c.slug === "pickles");
  return (
    <>
      <PhotoBanner
        title="Our kitchen"
        lead="Kairi is the Hindi word for raw green mango. It is where our first pickle began."
        src="/info/mango.jpg"
      />
      <div className="mx-auto grid max-w-[1200px] gap-14 px-gutter py-12 lg:gap-24 lg:px-gutter-lg lg:py-20">
        <Duo src="/info/cutmango.jpg" alt="Cut raw mango in a jar">
          <h2>We cook with the season</h2>
          <p>
            Raw mango arrives in summer, lemons in winter. We make each pickle when its main ingredient is at its
            best.
          </p>
          <p>When a batch is finished, it is finished until next season.</p>
        </Duo>
        <Duo src="/info/lemons.jpg" alt="Lemons in a wooden crate" flip>
          <h2>Time does most of the work</h2>
          <p>
            Mango and lime need weeks in salt, spice and mustard oil before they are ready to eat. We wait, then we
            pack.
          </p>
          <p className="!mt-6">
            <PillLink href={picklesLive ? "/shop/pickles" : "/shop"}>{picklesLive ? "Shop pickles" : "Shop all"}</PillLink>
          </p>
        </Duo>
        <PhotoCredits
          credits={used.map((k) => ({ name: credits[k].name, author: credits[k].author, url: credits[k].url }))}
        />
      </div>
    </>
  );
}
