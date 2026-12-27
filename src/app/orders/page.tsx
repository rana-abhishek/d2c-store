import type { Metadata } from "next";
import Link from "next/link";
import { outlineButton } from "@/components/account/field";
import { OrderList } from "@/components/orders/order-row";
import { requireShopper } from "@/server/auth/session";
import { listOrders } from "@/server/orders/read";

export const metadata: Metadata = { title: "Your orders | Kairi Lane", robots: { index: false, follow: false } };

export default async function OrdersPage() {
  const shopper = await requireShopper("/orders");
  const orders = await listOrders(shopper.id);
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">Your orders</h1>
      <div className="mt-8 max-w-[44rem]">
        {orders.length ? (
          <OrderList orders={orders} />
        ) : (
          <div className="border-t border-rule py-8">
            <p className="text-lead">You have not placed an order yet.</p>
            <p className="mt-1 text-muted">When you do, it will show up here.</p>
            <Link href="/shop" className={`${outlineButton} mt-5`}>
              Browse the shop
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
