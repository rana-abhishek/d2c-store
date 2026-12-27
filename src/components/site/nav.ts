export type NavCategory = { name: string; slug: string; hindiName: string };

const categoryLinks = (categories: NavCategory[]) => categories.map(({ name, slug }) => ({ name, href: `/shop/${slug}` }));

export const buildMainNav = (categories: NavCategory[]) => [
  { name: "Shop", href: "/shop" },
  ...categoryLinks(categories),
  { name: "Gift box", href: "/gift-box" },
  { name: "Our kitchen", href: "/our-kitchen" },
];

export const buildFooterColumns = (categories: NavCategory[]) => [
  {
    title: "Shop",
    links: [
      { name: "All products", href: "/shop" },
      ...categoryLinks(categories),
      { name: "Gift box", href: "/gift-box" },
    ],
  },
  {
    title: "Help",
    links: [
      { name: "Delivery", href: "/delivery" },
      { name: "Returns", href: "/returns" },
      { name: "Storage guide", href: "/storage-guide" },
      { name: "Contact", href: "/contact" },
      { name: "Find an order", href: "/find-order" },
    ],
  },
  {
    title: "About",
    links: [
      { name: "Our kitchen", href: "/our-kitchen" },
      { name: "Ingredients", href: "/ingredients" },
      { name: "Privacy", href: "/privacy" },
      { name: "Terms", href: "/terms" },
    ],
  },
];
