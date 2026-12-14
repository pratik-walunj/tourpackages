import { east } from "./destinations-east";
import { northWest } from "./destinations-north-west";
import { southCentral } from "./destinations-south-central";
import { states } from "./states";

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "10-3,5" -> [10,11,12,1,2,3,5] */
export function months(spec: string): number[] {
  const out: number[] = [];
  for (const part of spec.split(",")) {
    const [a, b = a] = part.trim().split("-").map(Number);
    for (let m = a; ; m = (m % 12) + 1) { if (!out.includes(m)) out.push(m); if (m === b) break; }
  }
  return out;
}

export type DestinationSeed = {
  stateSlug: string; stateName: string; slug: string; name: string; lat: number; lng: number; minDays: number; maxDays: number;
  months: number[]; airport: string; railhead: string; interests: string[]; attractions: string[]; summary: string; wiki: string; order: number;
};

export function allDestinations(): DestinationSeed[] {
  const out: DestinationSeed[] = [];
  for (const [stateSlug, block] of Object.entries({ ...northWest, ...southCentral, ...east })) {
    const state = states.find((s) => s.slug === stateSlug);
    if (!state) throw new Error(`Unknown state ${stateSlug}`);
    block.trim().split("\n").forEach((line, order) => {
      const c = line.split(" | ").map((x) => x.trim());
      if (c.length < 9 || c.length > 10) throw new Error(`Bad row (${c.length} columns): ${line.slice(0, 80)}`);
      const [lat, lng] = c[1].split(",").map(Number);
      const [minDays, maxDays] = c[2].split("-").map(Number);
      if (lat < 6 || lat > 37 || lng < 68 || lng > 98 || !minDays || !maxDays) throw new Error(`Bad numbers: ${c[0]}`);
      out.push({
        stateSlug, stateName: state.name, name: c[0], slug: slugify(c[0].replace(/\(.*?\)/g, "").split(",")[0]), lat, lng, minDays, maxDays,
        months: months(c[3]), airport: c[4], railhead: c[5], interests: c[6].split(",").map((s) => s.trim()), attractions: c[7].split(";").map((s) => s.trim()),
        summary: c[8], wiki: c[9] ?? c[0].replace(/\(.*?\)/g, "").trim(), order,
      });
    });
  }
  return out;
}
