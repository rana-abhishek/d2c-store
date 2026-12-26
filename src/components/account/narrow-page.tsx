/** Centered column for login and create account (drawings 18 to 20). */
export function NarrowPage({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-14">
      <div className="mx-auto max-w-[30rem]">
        <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">{title}</h1>
        <p className="mt-3.5 text-lead">{lead}</p>
        {children}
      </div>
    </div>
  );
}
