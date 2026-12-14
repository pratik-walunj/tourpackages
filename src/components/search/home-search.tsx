import { Button } from "@/components/ui/button";
import { BUDGETS } from "@/config/site";
import { MONTHS } from "@/lib/utils";

/** A plain GET form: works before and without JavaScript, and gives a shareable results URL. */
export function HomeSearch({ places }: { places: string[] }) {
  const label = "mb-1 block text-sm font-bold text-navy";
  return (
    <form action="/tour-packages" className="grid gap-3 rounded-card bg-white p-4 shadow-lift sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.6fr_1fr_0.75fr_1.1fr_auto] lg:items-end">
      <div className="sm:col-span-2 lg:col-span-1"><label className={label} htmlFor="hs-dest">Where would you like to go?</label><input id="hs-dest" name="q" list="hs-places" autoComplete="off" placeholder="Kashmir, Kerala, Shirdi…" className="field" /><datalist id="hs-places">{places.map((p) => <option key={p} value={p} />)}</datalist></div>
      <div><label className={label} htmlFor="hs-month">Travel month</label><select id="hs-month" name="month" className="field"><option value="">Any month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
      <div><label className={label} htmlFor="hs-pax">Travellers</label><input id="hs-pax" name="travellers" type="number" min={1} max={60} defaultValue={2} inputMode="numeric" className="field" /></div>
      <div className="sm:col-span-2 lg:col-span-1"><label className={label} htmlFor="hs-budget">Budget per person</label><select id="hs-budget" name="budget" className="field"><option value="">Any budget</option>{BUDGETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}</select></div>
      <Button type="submit" size="lg" className="sm:col-span-2 lg:col-span-1">Find My Perfect Holiday</Button>
    </form>
  );
}
