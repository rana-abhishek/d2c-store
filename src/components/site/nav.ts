export const categories = [
  { name: "Pickles", hindi: "अचार", href: "/shop/pickles" },
  { name: "Chutneys", hindi: "चटनी", href: "/shop/chutneys" },
  { name: "Spices", hindi: "मसाले", href: "/shop/spices" },
  { name: "Snacks", hindi: "नमकीन", href: "/shop/snacks" },
] as const;

export const mainNav = [
  { name: "Shop", href: "/shop" },
  ...categories.map(({ name, href }) => ({ name, href })),
  { name: "Gift box", href: "/gift-box" },
  { name: "Our kitchen", href: "/our-kitchen" },
] as const;

export const footerColumns = [
  {
    title: "Shop",
    links: [
      { name: "All products", href: "/shop" },
      ...categories.map(({ name, href }) => ({ name, href })),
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
] as const;
