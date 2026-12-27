"use client";

import { useActionState } from "react";
import { DoneBox, ErrorBox, ErrorSummary, Field, outlineButton, primaryButton } from "@/components/account/field";
import type { FormState } from "@/components/account/state";
import { addTeamMember, changeTeamRole, removeTeamMember, resetTeamPassword } from "@/app/admin/(panel)/team/actions";

const none: FormState = {};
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
      <Field label="Starting password" name="password" type="text" required minLength={min} maxLength={200} autoComplete="off"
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
      {s.error ? <ErrorBox>{s.error}</ErrorBox> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <label htmlFor={`pw-${id}`} className="mb-1.5 mt-5 block font-medium">New password for {name}</label>
      <input id={`pw-${id}`} name="password" type="text" required minLength={min} maxLength={200} autoComplete="off"
        aria-describedby={`pw-${id}-hint`} className="min-h-12 w-full rounded-lg border-[1.5px] border-[#B995A2] bg-white px-3.5 py-2.5" />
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
      {s.error ? <ErrorBox>{s.error}</ErrorBox> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <p>{name} will be logged out at once and cannot log in again.</p>
      <button type="submit" disabled={pending} className={`${outlineButton} mt-4 border-[#B3261E] text-[#7D1710]`}>{pending ? "Removing…" : `Yes, remove ${name}`}</button>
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
      {s.error ? <ErrorBox>{s.error}</ErrorBox> : null}
      {s.done ? <DoneBox>{s.done}</DoneBox> : null}
      <button type="submit" disabled={pending} className={outlineButton}>{next === "owner" ? `Make ${name} an owner` : `Make ${name} an admin`}</button>
    </form>
  );
}
