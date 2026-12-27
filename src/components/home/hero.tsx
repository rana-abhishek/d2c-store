import Image from "next/image";
import Link from "next/link";
import mango from "../../../public/home/mango.jpg";

/** Dark hero. The header (dark variant) floats over its top edge. Photo is CC0, see public/home/credits.json. */
export function Hero({ href = "/shop" }: { href?: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      <Image
        src={mango}
        alt="A raw green mango hanging on the branch"
        priority
        sizes="(min-width: 1024px) 960px, 100vw"
        className="absolute right-0 top-0 -z-10 h-[460px] w-full object-cover object-[50%_78%] lg:h-full lg:w-[66.7%] lg:object-[50%_62%]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#0D1609_36%,rgba(13,22,9,0)_58%,rgba(13,22,9,.35))] lg:bg-[linear-gradient(90deg,#0D1609_33.4%,rgba(13,22,9,.55)_48%,rgba(13,22,9,0)_66%)]" />
      <div className="px-gutter pb-16 pt-[22rem] lg:max-w-[47.5rem] lg:px-gutter-lg lg:pb-32 lg:pt-[13.5rem]">
        <h1 className="text-[2.875rem] leading-[1.04] tracking-tight lg:text-[5.125rem]">Picked green, for pickles worth the wait</h1>
        <p className="mt-3.5 max-w-[27rem] text-lead">Raw mangoes cut within a day of picking, then cured slowly in mustard oil.</p>
        <Link
          href={href}
          className="mt-5 inline-flex min-h-12 items-center rounded-pill bg-saffron px-7 text-lg font-semibold text-plum hover:brightness-95 lg:mt-8"
        >
          Shop mango pickle
        </Link>
      </div>
    </section>
  );
}
