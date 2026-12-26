import type { ProductSize } from "@/server/catalog";

/** The size named by `?size=` if it exists, else the first size in stock, else the first size. */
export function pickSize<T extends Pick<ProductSize, "id" | "stock">>(sizes: T[], param: string | string[] | undefined): T | undefined {
  const wanted = Array.isArray(param) ? param[0] : param;
  return sizes.find((s) => s.id === wanted) ?? sizes.find((s) => s.stock > 0) ?? sizes[0];
}
