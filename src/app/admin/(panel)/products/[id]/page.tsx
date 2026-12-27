import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/admin/guard";
import { listAdminCategories } from "@/server/admin/categories";
import { getAdminProduct } from "@/server/admin/products";
import { ProductForm } from "@/components/admin/products/product-form";
import { ConfirmAction } from "@/components/admin/products/confirm-action";
import { deleteProductAction, productStatusAction, saveProductAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const product = await getAdminProduct(id);
  if (!product) notFound();
  const categories = (await listAdminCategories()).filter((c) => c.status !== "archived" || c.id === product.categoryId);
  const created = (await searchParams).created;
  const s = product.status;
  return (
    <>
      <Link href="/admin/products" className="inline-flex min-h-11 items-center underline underline-offset-4">← Products</Link>
      <h1 className="text-h1 leading-tight lg:text-5xl">{product.name}</h1>
      <p className="mt-2 text-muted">Status: <b>{s[0]!.toUpperCase() + s.slice(1)}</b>. Store address: /shop/…/{product.slug}</p>
      {created ? <p role="status" className="mt-4 rounded-xl border-[1.5px] border-plum bg-blush px-5 py-3">Product added as a draft.</p> : null}
      <div className="mt-5 flex flex-wrap items-start gap-3">
        {s !== "published" && s !== "archived" ? (
          <ConfirmAction ask={false} label="Publish" title="" message="" confirmLabel="" action={productStatusAction.bind(null, product.id, "published")} />
        ) : null}
        {s === "published" ? (
          <ConfirmAction label="Hide from store" title="Hide this product?" message="It disappears from the store at once. Carts that hold it show it as no longer available." confirmLabel="Hide" action={productStatusAction.bind(null, product.id, "hidden")} />
        ) : null}
        {s === "archived" ? <ConfirmAction ask={false} label="Restore as draft" title="" message="" confirmLabel="" action={productStatusAction.bind(null, product.id, "draft")} /> : null}
        {s !== "archived" ? (
          <ConfirmAction danger label="Delete" title="Delete this product?" message="If it is in any past order it is archived instead, so orders stay readable. Otherwise it is removed for good." confirmLabel="Delete" action={deleteProductAction.bind(null, product.id)} />
        ) : null}
      </div>
      <ProductForm key={product.sizes.map((s) => s.id).join(",")} product={product} categories={categories} action={saveProductAction.bind(null, product.id)} uploadReady={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />
    </>
  );
}
