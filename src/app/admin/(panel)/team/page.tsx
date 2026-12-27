import { AddMemberForm, RemoveForm, ResetPasswordForm, RoleForm } from "@/components/admin/team/team-forms";
import { requireOwner } from "@/server/admin/guard";
import { listTeam } from "@/server/admin/team";
import { PASSWORD_MIN } from "@/server/auth/password";
import { getSql } from "@/server/db";

export const dynamic = "force-dynamic";

const summary = "inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4";

export default async function TeamPage() {
  const me = await requireOwner();
  const team = await listTeam(getSql());
  return (
    <>
      <h1 className="text-h1 leading-tight lg:text-5xl">Team</h1>
      <p className="mt-2 max-w-prose text-muted">Owners can do everything. Admins handle orders, products and codes.</p>

      <section aria-labelledby="people" className="mt-8">
        <h2 id="people" className="text-h3">People</h2>
        <ul className="mt-3 border-t border-rule">
          {team.map((m) => (
            <li key={m.id} className="border-b border-rule py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p><b className="font-semibold">{m.name}</b>{m.id === me.id ? " (you)" : ""}</p>
                <p className="text-muted">{m.email}</p>
                <p className={`rounded-pill px-3.5 py-1 text-small font-medium ${m.active ? "bg-blush" : "bg-[#EFE3E7] text-[#5E3A47]"}`}>
                  {m.active ? (m.role === "owner" ? "Owner" : "Admin") : "Removed"}
                </p>
              </div>
              {m.active ? (
                <div className="mt-2 flex flex-wrap gap-x-6">
                  <details>
                    <summary className={summary}>Reset password<span className="sr-only">, {m.name}</span></summary>
                    <div className="pb-3"><ResetPasswordForm id={m.id} name={m.name} min={PASSWORD_MIN} /></div>
                  </details>
                  <details>
                    <summary className={summary}>Change role<span className="sr-only">, {m.name}</span></summary>
                    <div className="py-3"><RoleForm id={m.id} name={m.name} role={m.role} /></div>
                  </details>
                  <details>
                    <summary className={summary}>Remove<span className="sr-only">, {m.name}</span></summary>
                    <div className="py-3"><RemoveForm id={m.id} name={m.name} /></div>
                  </details>
                </div>
              ) : (
                <p className="mt-2 text-muted">Cannot log in. Add them again to bring them back.</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="add" className="mt-10 max-w-[460px]">
        <h2 id="add" className="text-h3">Add a person</h2>
        <AddMemberForm min={PASSWORD_MIN} />
      </section>
    </>
  );
}
