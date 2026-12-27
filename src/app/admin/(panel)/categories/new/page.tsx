import Link from "next/link";
import { requireAdmin } from "@/server/admin/guard";
import { CategoryForm } from "@/components/admin/categories/category-form";
import { saveCategoryAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/categories" className="inline-flex min-h-11 items-center underline underline-offset-4">← Categories</Link>
      <h1 className="text-h1 leading-tight lg:text-5xl">Add a category</h1>
      <CategoryForm action={saveCategoryAction.bind(null, null)} />
    </>
  );
}
