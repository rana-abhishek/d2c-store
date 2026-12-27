import type { SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const box = (error?: string) => `w-full rounded-lg border-[1.5px] bg-white px-3.5 py-2.5 ${error ? "border-[#B3261E]" : "border-[#B995A2]"}`;

function Wrap({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} className="mt-2 text-small text-muted">{hint}</p> : null}
      {error ? <p id={`${id}-error`} className="mt-2 text-small font-medium text-[#7D1710]">{error}</p> : null}
    </div>
  );
}
const described = (id: string, error?: string, hint?: string) => [error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;

export function TextArea({ label, name, error, hint, ...rest }: { label: string; name: string; error?: string; hint?: string } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  const id = `f-${name}`;
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <textarea id={id} name={name} rows={3} aria-invalid={error ? true : undefined} aria-describedby={described(id, error, hint)} className={`${box(error)} min-h-24`} {...rest} />
    </Wrap>
  );
}

export function Select({ label, name, error, hint, children, ...rest }: { label: string; name: string; error?: string; hint?: string } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  const id = `f-${name}`;
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <select id={id} name={name} aria-invalid={error ? true : undefined} aria-describedby={described(id, error, hint)} className={`${box(error)} min-h-12`} {...rest}>
        {children}
      </select>
    </Wrap>
  );
}
