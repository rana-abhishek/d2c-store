import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { SizePicker } from "../src/components/product/size-picker";
import { ProductCard } from "../src/components/product/product-card";
import type { Product, ProductSize } from "../src/server/catalog";

const size = (id: string, stock: number): ProductSize => ({ id, label: `${id} g`, grams: 100, pricePaise: 25000, stock, sort: 0 });

it("renders a sold-out size as a disabled, non-link item with 'Sold out'", () => {
  const html = renderToStaticMarkup(
    createElement(SizePicker, { sizes: [size("300", 0), size("500", 8)], selectedId: "500", basePath: "/shop/pickles/x" }),
  );
  const soldOut = html.split("<li")[1];
  expect(soldOut).toContain('aria-disabled="true"');
  expect(soldOut).toContain("Sold out");
  expect(soldOut).not.toContain("<a ");
  const available = html.split("<li")[2];
  expect(available).toContain('href="/shop/pickles/x?size=500"');
  expect(available).toContain('aria-current="true"');
});

it("marks a selected sold-out size as current with the selected border", () => {
  const html = renderToStaticMarkup(
    createElement(SizePicker, { sizes: [size("300", 0), size("500", 8)], selectedId: "300", basePath: "/shop/pickles/x" }),
  );
  const [soldOut, available] = [html.split("<li")[1], html.split("<li")[2]];
  expect(soldOut).toContain('aria-current="true"');
  expect(soldOut).toContain("border-plum");
  expect(available).not.toContain('aria-current');
});

it("the card's Add to cart label starts with its visible text", () => {
  const product = { id: "1", slug: "x", categorySlug: "pickles", name: "Raw Mango Pickle", shortLine: "s", spiceLevel: 2, packArt: "a:jar:b:#2E6B3A", photoUrl: null, sizes: [size("300", 5)] } as unknown as Product;
  const html = renderToStaticMarkup(createElement(ProductCard, { product }));
  expect(html).toContain('aria-label="Add to cart, Raw Mango Pickle"');
  expect(html).toContain(">Add to cart<");
});
