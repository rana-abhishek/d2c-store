export function DemoBanner() {
  return (
    <section aria-label="Demo notice">
      <p className="bg-plum px-5 py-2.5 text-center text-[0.8125rem] leading-snug text-white md:text-small">
        <span className="md:hidden">
          Demo store: nothing is really sold. Don’t enter real details.
        </span>
        <span className="hidden md:inline">
          Demo store: nothing here is really for sale. Please don’t enter real
          details or a password you use elsewhere.
        </span>
      </p>
    </section>
  );
}
