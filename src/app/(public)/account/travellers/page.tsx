import { ActionForm, FInput } from "@/components/ui/action-form";
import { addTraveller, removeTraveller } from "@/features/customers/actions";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function Travellers() {
  const { customer } = await requireCustomer("/account/travellers");
  const items = await db.traveller.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "asc" } });
  return (
    <><h1 className="text-3xl">Travellers</h1><p className="mb-6 mt-2 text-muted">Saved travellers fill in your booking form. We store only the name and age.</p>
      {items.length > 0 && <ul className="mb-8 divide-y divide-line border-y border-line">{items.map((t) => <li key={t.id} className="flex items-center justify-between gap-4 py-2"><span><strong className="text-navy">{t.fullName}</strong>, {t.age}</span><ActionForm action={removeTraveller.bind(null, t.id)} submit="Remove" variant="ghost" inline /></li>)}</ul>}
      <div className="card max-w-lg p-6"><h2 className="mb-4 text-xl">Add a traveller</h2><ActionForm action={addTraveller} submit="Save traveller" resetOnSuccess><FInput name="fullName" label="Full name" /><FInput name="age" label="Age" type="number" min={0} max={110} inputMode="numeric" /></ActionForm></div></>
  );
}
