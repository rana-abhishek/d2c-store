import type { InputHTMLAttributes } from "react";

export const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-pill bg-saffron px-8 py-3 text-[1.1875rem] font-semibold text-plum disabled:opacity-60";
export const outlineButton =
  "inline-flex min-h-11 items-center justify-center rounded-pill border-[1.5px] border-plum px-6 py-2 font-semibold";
export const textLink = "inline-flex min-h-11 min-w-11 items-center justify-center underline underline-offset-4";

/** A labelled input. The error is tied to it with aria-describedby, so screen readers read both. */
export function Field({
  label,
  name,
  error,
  hint,
  ...input
}: { label: string; name: string; error?: string; hint?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = `f-${name}`;
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="mt-5">
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`min-h-12 w-full rounded-lg border-[1.5px] bg-white px-3.5 py-2.5 ${error ? "border-[#B3261E]" : "border-[#B995A2]"}`}
        {...input}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-2 text-small text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-small font-medium text-[#7D1710]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The red box from the drawings: a short bold line, then what to do. */
export function ErrorBox({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="mt-6 rounded-xl border-[1.5px] border-[#B3261E] bg-[#FBE4DF] px-5 py-4 text-[#7D1710]">
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <p>{children}</p> : null}
    </div>
  );
}

/** Announces failed field checks to screen readers. Each item links to its field. Works without JavaScript. */
export function ErrorSummary({ errors, id }: { errors?: Partial<Record<string, string>>; id?: string }) {
  const items = Object.entries(errors ?? {}).filter(([, m]) => m);
  if (items.length === 0) return null;
  return (
    <div id={id} tabIndex={id ? -1 : undefined} role="alert" className="mt-6 rounded-xl border-[1.5px] border-[#B3261E] bg-[#FBE4DF] px-5 py-4 text-[#7D1710]">
      <p className="font-semibold">Please check the highlighted fields.</p>
      <ul className="mt-1 list-disc pl-5">
        {items.map(([name, message]) => (
          <li key={name}>
            <a href={`#f-${name}`} className="underline underline-offset-4">
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DoneBox({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="mt-6 rounded-xl border-[1.5px] border-plum bg-blush px-5 py-4">
      {children}
    </div>
  );
}
