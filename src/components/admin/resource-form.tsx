"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useContext, useState } from "react";
import { ActionForm, Errors, FCheck, FInput, FSelect, FTextarea } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import type { Field, Options } from "@/features/admin/fields";
import type { FormResult } from "@/lib/form";
import { cn, MONTHS } from "@/lib/utils";

type Values = Record<string, unknown>;
const WIDE = ["textarea", "markdown", "lines", "images", "months", "tags", "rels", "object", "rows"];
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const choices = (f: Field, options: Options) => (f.options ? Object.entries(f.options).map(([value, label]) => ({ value, label })) : (f.rel && options[f.rel]) || []);

export function ResourceForm({ action, fields, values, options, version, submit }: { action: (f: FormData) => Promise<FormResult>; fields: Field[]; values: Values; options: Options; version?: string; submit: string }) {
  const groups = [...new Set(fields.map((f) => f.group ?? "Details"))];
  return (
    <ActionForm action={action} submit={submit} className="space-y-6 [&>div:last-child]:sticky [&>div:last-child]:bottom-0 [&>div:last-child]:-mx-1 [&>div:last-child]:border-t [&>div:last-child]:border-line [&>div:last-child]:bg-canvas [&>div:last-child]:px-1 [&>div:last-child]:py-3">
      {version && <input type="hidden" name="version" value={version} />}
      {groups.map((g) => (
        <section key={g} className="card p-5 sm:p-6">
          <h2 className="mb-4 text-xl">{g}</h2>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            {fields.filter((f) => (f.group ?? "Details") === g).map((f) => <div key={f.name} className={cn("min-w-0", WIDE.includes(f.kind) && "sm:col-span-2")}><FieldInput f={f} name={f.name} v={values[f.name]} options={options} /></div>)}
          </div>
        </section>
      ))}
    </ActionForm>
  );
}

function FieldInput({ f, name, v, options }: { f: Field; name: string; v: unknown; options: Options }) {
  const common = { name, label: f.label, hint: f.hint, optional: !f.required };
  switch (f.kind) {
    case "bool": return <FCheck name={name} label={f.label} hint={f.hint} defaultChecked={!!v} />;
    case "textarea": case "lines": case "images": return <FTextarea {...common} defaultValue={str(v)} rows={f.kind === "textarea" ? 3 : 5} />;
    case "markdown": return <FTextarea {...common} defaultValue={str(v)} rows={22} className="[&_textarea]:font-mono [&_textarea]:text-sm" />;
    case "select": case "rel": return <FSelect {...common} defaultValue={str(v)}>{(!f.required || !v) && <option value="">{f.required ? "Choose…" : "None"}</option>}{choices(f, options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</FSelect>;
    case "number": return <FInput {...common} type="number" step={f.float ? "any" : 1} min={f.min ?? 0} max={f.max} defaultValue={str(v)} />;
    case "date": return <FInput {...common} type="date" defaultValue={str(v)} />;
    case "months": return <Picks name={name} label={f.label} items={MONTHS.map((m, i) => ({ value: String(i + 1), label: m.slice(0, 3) }))} selected={(v as number[]).map(String)} />;
    case "tags": return <Picks name={name} label={f.label} items={choices(f, options)} selected={v as string[]} />;
    case "rels": return <Checklist name={name} label={f.label} items={choices(f, options)} selected={v as string[]} />;
    case "object": return <fieldset><legend className="mb-3 font-bold text-navy">{f.label}</legend><div className="grid gap-4 sm:grid-cols-2">{f.fields!.map((c) => <FieldInput key={c.name} f={c} name={`${name}.${c.name}`} v={(v as Values)[c.name]} options={options} />)}</div></fieldset>;
    case "rows": return <Rows f={f} name={name} initial={v as Values[]} options={options} />;
    default: return <FInput {...common} defaultValue={str(v)} />;
  }
}

type PickProps = { name: string; label: string; items: { value: string; label: string }[]; selected: string[] };
const Picks = ({ name, label, items, selected }: PickProps) => (
  <fieldset><legend className="mb-1 text-sm font-semibold text-navy">{label}</legend>
    <div className="flex flex-wrap gap-2">{items.map((o) => <label key={o.value} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-control border border-line bg-white px-3 text-sm font-semibold has-[:checked]:border-navy has-[:checked]:bg-[#eef3f8]"><input type="checkbox" name={name} value={o.value} defaultChecked={selected.includes(o.value)} className="size-4 accent-navy" />{o.label}</label>)}</div></fieldset>
);

/** Chosen items stay listed first. Hidden items keep their checkbox in the form, so filtering never drops a choice. */
function Checklist({ name, label, items, selected }: PickProps) {
  const [q, setQ] = useState("");
  const [first] = useState(() => new Set(selected));
  const sorted = [...items].sort((a, b) => Number(first.has(b.value)) - Number(first.has(a.value)));
  return (
    <fieldset><legend className="mb-1 text-sm font-semibold text-navy">{label}</legend>
      {items.length > 12 && <input type="search" aria-label={`Filter ${label.toLowerCase()}`} placeholder="Type to filter" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} className="field mb-2" />}
      <div tabIndex={0} role="group" aria-label={label} className="max-h-56 overflow-y-auto rounded-control border border-line bg-white p-2 sm:columns-2">
        {!items.length && <p className="p-2 text-muted">None have been added yet.</p>}
        {sorted.map((o) => <label key={o.value} hidden={!o.label.toLowerCase().includes(q.toLowerCase())} className={cn("min-h-9 cursor-pointer break-inside-avoid items-center gap-2 px-2 text-sm", o.label.toLowerCase().includes(q.toLowerCase()) && "flex")}><input type="checkbox" name={name} value={o.value} defaultChecked={first.has(o.value)} className="size-4 shrink-0 accent-navy" />{o.label}</label>)}
      </div></fieldset>
  );
}

function Rows({ f, name, initial, options }: { f: Field; name: string; initial: Values[]; options: Options }) {
  const error = useContext(Errors)[name];
  const [rows, setRows] = useState(() => initial.map((data, key) => ({ key, data })));
  const [next, setNext] = useState(initial.length);
  const patch = (key: number, n: string, v: unknown) => setRows((all) => all.map((r) => (r.key === key ? { ...r, data: { ...r.data, [n]: v } } : r)));
  const move = (i: number, by: number) => setRows((all) => { const c = [...all]; [c[i], c[i + by]] = [c[i + by], c[i]]; return c; });
  const add = () => { setRows([...rows, { key: next, data: Object.fromEntries(f.fields!.map((c) => [c.name, c.initial ?? (c.kind === "bool" ? false : "")])) }]); setNext(next + 1); };
  return (
    <fieldset aria-invalid={!!error} tabIndex={error ? -1 : undefined}>
      <legend className="font-bold text-navy">{f.label}</legend>
      {f.hint && <p className="text-sm text-muted">{f.hint}</p>}
      {error && <p role="alert" className="mt-1 text-sm font-semibold text-[#b42318]">{error}</p>}
      <input type="hidden" name={name} value={JSON.stringify(rows.map((r) => r.data))} />
      <ol className="mt-3 space-y-4">
        {rows.map((r, i) => (
          <li key={r.key} className="border-l-2 border-navy/20 pl-4">
            <div className="mb-1 flex items-center justify-between"><span className="text-sm font-bold text-muted">{i + 1}</span>
              <span className="flex">
                <button type="button" disabled={!i} onClick={() => move(i, -1)} aria-label={`Move row ${i + 1} up`} className="grid size-10 place-items-center rounded-control hover:bg-canvas disabled:opacity-30"><ArrowUp className="size-4" aria-hidden /></button>
                <button type="button" disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move row ${i + 1} down`} className="grid size-10 place-items-center rounded-control hover:bg-canvas disabled:opacity-30"><ArrowDown className="size-4" aria-hidden /></button>
                <button type="button" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label={`Remove row ${i + 1}`} className="grid size-10 place-items-center rounded-control text-[#b42318] hover:bg-[#fef3f2]"><Trash2 className="size-4" aria-hidden /></button>
              </span></div>
            <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {f.fields!.map((c) => {
                const v = str(r.data[c.name]), set = (x: unknown) => patch(r.key, c.name, x);
                if (c.kind === "bool") return <label key={c.name} className="flex min-h-11 items-center gap-2 self-end font-semibold text-navy"><input type="checkbox" checked={!!r.data[c.name]} onChange={(e) => set(e.target.checked)} className="size-5 accent-navy" />{c.label}</label>;
                if (c.kind === "textarea") return <Textarea key={c.name} label={c.label} value={v} rows={3} onChange={(e) => set(e.target.value)} className="sm:col-span-2 lg:col-span-3" />;
                if (c.kind === "select" || c.kind === "rel") return <Select key={c.name} label={c.label} value={v} onChange={(e) => set(e.target.value)}><option value="">Choose…</option>{choices(c, options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>;
                return <Input key={c.name} label={c.label} type={c.kind === "number" ? "number" : "text"} value={v} onChange={(e) => set(e.target.value)} />;
              })}
            </div>
          </li>
        ))}
      </ol>
      <Button variant="outline" size="sm" className="mt-4" onClick={add}><Plus aria-hidden />{f.addLabel ?? "Add row"}</Button>
    </fieldset>
  );
}
