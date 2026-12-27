import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/admin/guard";
import { getAdminCategory } from "@/server/admin/categories";
import { CategoryForm } from "@/components/admin/categories/category-form";
import { saveCategoryAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const c = await getAdminCategory((await params).id);
  if (!c) notFound();
  return (
    <>
      <Link href="/admin/categories" className="inline-flex min-h-11 items-center underline underline-offset-4">← Categories</Link>
      <h1 className="text-h1 leading-tight lg:text-5xl">{c.name}</h1>
      <CategoryForm category={c} action={saveCategoryAction.bind(null, c.id)} />
    </>
  );
}
