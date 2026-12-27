"use client";

import { useActionState, useEffect, useRef } from "react";
import { DoneBox, ErrorBox, ErrorSummary, Field, outlineButton, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { addTeamMember, changeTeamRole, removeTeamMember, resetTeamPassword } from "@/app/admin/(panel)/team/actions";

const none: FormState = {};
/** Refusal from the server (for example the last owner). Announced, and takes focus so it is not missed. The control points to it with aria-describedby. */
function Refusal({ id, children }: { id: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), [children]);
  return (
    <div ref={ref} id={id} tabIndex={-1} role="alert" className="mt-6 rounded-xl border-[1.5px] border-[#B3261E] bg-[#FBE4DF] px-5 py-4 text-[#7D1710]">
      <p>{children}</p>
    </div>
  );
}

const select = "min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5";

export function AddMemberForm({ min }: { min: number }) {
  const [s, action, pending] = useActionState(addTeamMember, none);
  return (
    <form action={action} noValidate key={s.done ? "done" : "form"}>
      <ErrorSummary errors={s.fieldErrors} />
      {s.error && !s.fieldErrors ? <ErrorBox>{s.error}</ErrorBox> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <Field label="Name" name="name" required maxLength={80} autoComplete="off" defaultValue={s.values?.name} error={s.fieldErrors?.name} />
      <Field label="Email" name="email" type="email" required maxLength={254} autoComplete="off" defaultValue={s.values?.email} error={s.fieldErrors?.email} />
      <div className="mt-5">
        <label htmlFor="f-role" className="mb-1.5 block font-medium">Role</label>
        <select id="f-role" name="role" defaultValue={s.values?.role || "admin"} className={select}>
          <option value="admin">Admin: orders, products, codes</option>
          <option value="owner">Owner: also team and settings</option>
        </select>
      </div>
      <Field label="Starting password" name="password" type="password" required minLength={min} maxLength={200} autoComplete="new-password"
        hint={`At least ${min} characters. You tell them this yourself; nothing is emailed.`} error={s.fieldErrors?.password} />
      <button type="submit" disabled={pending} className={`${primaryButton} mt-7`}>{pending ? "Adding…" : "Add person"}</button>
    </form>
  );
}

export function ResetPasswordForm({ id, name, min }: { id: string; name: string; min: number }) {
  const [s, action, pending] = useActionState(resetTeamPassword, none);
  return (
    <form action={action} noValidate key={s.done ? "done" : "form"}>
      <input type="hidden" name="id" value={id} />
      {s.error ? <Refusal id={`pw-${id}-error`}>{s.error}</Refusal> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <label htmlFor={`pw-${id}`} className="mb-1.5 mt-5 block font-medium">New password for {name}</label>
      <input id={`pw-${id}`} name="password" type="password" required minLength={min} maxLength={200} autoComplete="new-password"
        aria-describedby={s.error ? `pw-${id}-error pw-${id}-hint` : `pw-${id}-hint`} aria-invalid={s.error ? true : undefined} className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5" />
      <p id={`pw-${id}-hint`} className="mt-2 text-small text-muted">At least {min} characters.</p>
      <button type="submit" disabled={pending} className={`${primaryButton} mt-4`}>{pending ? "Saving…" : "Change password"}</button>
    </form>
  );
}

export function RemoveForm({ id, name }: { id: string; name: string }) {
  const [s, action, pending] = useActionState(removeTeamMember, none);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {s.error ? <Refusal id={`rm-${id}-error`}>{s.error}</Refusal> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <p>{name} will be logged out at once and cannot log in again.</p>
      <button type="submit" disabled={pending} aria-describedby={s.error ? `rm-${id}-error` : undefined} className={`${outlineButton} mt-4 border-[#B3261E] text-[#7D1710]`}>{pending ? "Removing…" : `Yes, remove ${name}`}</button>
    </form>
  );
}

export function RoleForm({ id, name, role }: { id: string; name: string; role: "owner" | "admin" }) {
  const [s, action, pending] = useActionState(changeTeamRole, none);
  const next = role === "owner" ? "admin" : "owner";
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="role" value={next} />
      {s.error ? <Refusal id={`role-${id}-error`}>{s.error}</Refusal> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <button type="submit" disabled={pending} aria-describedby={s.error ? `role-${id}-error` : undefined} className={outlineButton}>{next === "owner" ? `Make ${name} an owner` : `Make ${name} an admin`}</button>
    </form>
  );
}
