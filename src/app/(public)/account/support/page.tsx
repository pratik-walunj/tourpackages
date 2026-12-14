import { Status } from "@/components/account/lists";
import { ActionForm, FInput, FTextarea } from "@/components/ui/action-form";
import { createSupport } from "@/features/customers/actions";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp, titleCase } from "@/lib/utils";

export default async function Support() {
  const { customer } = await requireCustomer("/account/support");
  const items = await db.supportRequest.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <><h1 className="mb-6 text-3xl">Support</h1><div className="card max-w-2xl p-6"><h2 className="mb-4 text-xl">Ask for help</h2><ActionForm action={createSupport} submit="Send request" resetOnSuccess><FInput name="subject" label="Subject" hint="Include your booking reference if you have one" /><FTextarea name="message" label="How can we help?" /></ActionForm></div>
      {items.length > 0 && <ul className="mt-8 space-y-4">{items.map((s) => <li key={s.id} className="border-t border-line pt-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg">{s.subject}</h2><Status tone={s.status === "RESOLVED" ? "good" : "plain"}>{titleCase(s.status)}</Status></div><p className="text-sm text-muted">{formatStamp(s.createdAt)}</p><p className="mt-2 whitespace-pre-line">{s.message}</p>{s.response && <div className="mt-3 rounded-control bg-teal-tint p-4"><p className="text-sm font-bold">Reply</p><p className="whitespace-pre-line">{s.response}</p></div>}</li>)}</ul>}</>
  );
}
