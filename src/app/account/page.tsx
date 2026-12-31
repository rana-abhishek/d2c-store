import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "./actions";
import { OrderList } from "@/components/orders/order-row";
import { AddressCard } from "@/components/account/address-card";
import { SampleNote } from "@/components/account/sample-shopper";
import { outlineButton, textLink } from "@/components/account/field";
import { ADDRESS_MAX, listAddresses } from "@/server/auth/addresses";
import { requireShopper } from "@/server/auth/session";
import { getPasswordHash } from "@/server/auth/shoppers";
import { listOrders } from "@/server/orders/read";

export const metadata: Metadata = { title: "Your account | Kairi Lane", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const shopper = await requireShopper("/account");
  const [addresses, orders] = await Promise.all([listAddresses(shopper.id), listOrders(shopper.id, 4)]);
  const seeded = shopper.seedRole !== null;
  const hasPassword = seeded ? false : (await getPasswordHash(shopper.id)) !== null;
  const first = shopper.name.split(" ")[0];
  return (
    <div className="px-gutter py-8 lg:px-gutter-lg lg:py-12">
      <h1 className="text-[2.5rem] leading-tight lg:text-[3.75rem]">Hello, {first}</h1>
      <div className="mt-8 grid gap-12 lg:mt-10 lg:grid-cols-[1fr_25rem] lg:gap-[4.5rem]">
        <section aria-labelledby="orders-h">
          <h2 id="orders-h" className="mb-3 text-[1.75rem] lg:text-[2.125rem]">
            Your orders
          </h2>
          {orders.length ? (
            <>
              <OrderList orders={orders.slice(0, 3)} />
              <p className="mt-3">
                <Link href="/orders" className={textLink}>
                  {orders.length > 3 ? "See all orders" : "Open orders page"}
                </Link>
              </p>
            </>
          ) : (
            <div className="border-t border-rule py-8">
              <p className="text-lead">You have not placed an order yet.</p>
              <p className="mt-1 text-muted">When you do, it will show up here.</p>
              <Link href="/shop" className={`${outlineButton} mt-5`}>
                Browse the shop
              </Link>
            </div>
          )}
        </section>
        <div className="grid content-start gap-4">
          <section aria-labelledby="addr-h">
            <h2 id="addr-h" className="sr-only">
              Saved addresses
            </h2>
            {addresses.length ? (
              <ul className="grid gap-4">
                {addresses.map((a) => (
                  <AddressCard key={a.id} address={a} />
                ))}
              </ul>
            ) : (
              <div className="rounded-[14px] bg-blush p-6">
                <h3 className="mb-3 text-h3">Saved address</h3>
                <p>You have no saved address yet.</p>
              </div>
            )}
            {addresses.length < ADDRESS_MAX ? (
              <p className="mt-2">
                <Link href="/account/addresses/new" className={textLink}>
                  {addresses.length ? "Add another" : "Add an address"}
                </Link>
              </p>
            ) : null}
          </section>
          <section aria-labelledby="details-h" className="rounded-[14px] bg-blush p-6">
            <h2 id="details-h" className="mb-3 text-h3">
              Your details
            </h2>
            <p>{shopper.name}</p>
            <p className="break-words">{shopper.email}</p>
            {seeded ? <SampleNote /> : null}
            <ul className="mt-2">
              {seeded ? null : hasPassword ? (
                <li>
                  <Link href="/account/password" className={textLink}>
                    Change password
                  </Link>
                </li>
              ) : (
                <li>You sign in with Google.</li>
              )}
              <li>
                <form action={logout}>
                  <button type="submit" className={textLink}>
                    Log out
                  </button>
                </form>
              </li>
              {seeded ? null : (
                <li>
                  <Link href="/account/delete" className={textLink}>
                    Delete account
                  </Link>
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
