import { CodeForm } from "@/components/admin/codes/code-form";
import { requireAdmin } from "@/server/admin/guard";

export const dynamic = "force-dynamic";

export default async function NewCodePage() {
  await requireAdmin();
  return (
    <>
      <h1 className="text-h1 leading-tight lg:text-5xl">Add a code</h1>
      <CodeForm initial={{}} />
    </>
  );
}
