import type { Metadata } from "next";
import { AdminShell, type NavItem } from "@/components/admin/shell/admin-shell";
import { requireAdmin } from "@/server/admin/guard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin | Kairi Lane", robots: { index: false, follow: false } };

const ITEMS: (NavItem & { owner?: boolean })[] = [
  { name: "Overview", href: "/admin" },
  { name: "Orders", href: "/admin/orders" },
  { name: "Products", href: "/admin/products" },
  { name: "Categories", href: "/admin/categories" },
  { name: "Discount codes", href: "/admin/codes" },
  { name: "Team", href: "/admin/team", owner: true },
  { name: "Settings", href: "/admin/settings", owner: true },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // Checked in the database on every request. Hiding links below is only for looks; each page checks again.
  const admin = await requireAdmin();
  const items = ITEMS.filter((i) => !i.owner || admin.role === "owner").map(({ name, href }) => ({ name, href }));
  return (
    <AdminShell items={items} me={{ name: admin.name, role: admin.role }}>
      {children}
    </AdminShell>
  );
}
