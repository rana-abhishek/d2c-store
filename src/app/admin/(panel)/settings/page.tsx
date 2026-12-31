import { RestoreForm } from "@/components/admin/settings/restore-form";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { requireOwner } from "@/server/admin/guard";
import { readSettingsValues } from "@/server/admin/settings-write";
import { getSql } from "@/server/db";

export const dynamic = "force-dynamic";

const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));

export default async function SettingsPage() {
  await requireOwner();
  const s = await readSettingsValues(getSql());
  return (
    <>
      <h1 className="text-h1 leading-tight lg:text-5xl">Settings</h1>
      <p className="mt-2 max-w-prose text-muted">Changes show on the store straight away.</p>
      <div className="max-w-[640px]">
        <SettingsForm
          v={{
            freeMin: rupees(s.freeDeliveryMinPaise),
            fee: rupees(s.deliveryFeePaise),
            boxes: s.giftBoxes.map((b) => ({ label: b.label, jars: b.jars, price: rupees(b.pricePaise) })),
            zones: s.pinZones.map((z) => ({ name: z.name, digits: z.firstDigits.join(", "), min: z.minDays, max: z.maxDays })),
          }}
        />
        <section aria-labelledby="restore" className="mt-14 border-t border-rule pt-8">
          <h2 id="restore" className="text-h3">Restore original store</h2>
          <p className="mt-2">
            Puts products, prices, stock, categories, codes and settings back to how the store started. Replaces all
            orders and customer accounts with the sample ones, and deletes all carts and gift boxes. Admin accounts are
            kept.
          </p>
          <RestoreForm />
        </section>
      </div>
    </>
  );
}
