import Link from "next/link";
import { requireAdmin } from "@/server/admin/guard";
import { listAdminCategories } from "@/server/admin/categories";
import { ProductForm } from "@/components/admin/products/product-form";
import { saveProductAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdmin();
  const categories = (await listAdminCategories()).filter((c) => c.status !== "archived");
  return (
    <>
      <Link href="/admin/products" className="inline-flex min-h-11 items-center underline underline-offset-4">← Products</Link>
      <h1 className="text-h1 leading-tight lg:text-5xl">Add a product</h1>
      <p className="mt-2 text-muted">It starts as a draft. Publish it from its page when it is ready.</p>
      <ProductForm categories={categories} action={saveProductAction.bind(null, null)} uploadReady={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />
    </>
  );
}
