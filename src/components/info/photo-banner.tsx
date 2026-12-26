import Image from "next/image";

export type Photo = { src: string; alt: string };

/** Full-width photo with the page title laid over a plum wash. Decorative photo, so empty alt by default. */
export function PhotoBanner({ title, lead, src }: { title: string; lead: string; src: string }) {
  return (
    <div className="relative isolate flex min-h-72 items-end overflow-hidden bg-plum text-white lg:min-h-96">
      <Image src={src} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-45" />
      <div className="mx-auto w-full max-w-[1200px] px-gutter py-10 lg:px-gutter-lg lg:py-14">
        <h1 className="text-[length:var(--text-h1)] leading-[1.05] lg:text-[length:var(--text-h1-lg)]">{title}</h1>
        <p className="mt-3.5 max-w-xl text-lead">{lead}</p>
      </div>
    </div>
  );
}

export function PhotoCredits({ credits }: { credits: { name: string; author: string; url: string }[] }) {
  return (
    <div className="mt-16 text-small text-muted">
      <p>Photos, all CC0:</p>
      <ul>
        {credits.map((c) => (
          <li key={c.url}>
            <a href={c.url} className="inline-flex min-h-11 min-w-11 items-center justify-center underline underline-offset-2" rel="noreferrer">
              {c.name}
            </a>
            {c.author !== "None" && ` by ${c.author}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
