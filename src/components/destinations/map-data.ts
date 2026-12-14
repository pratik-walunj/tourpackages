import type { DestinationCardData, getRegions } from "@/features/catalogue/queries";
import type { MapPoint, MapRegion } from "./india-map";

/** Equirectangular projection scaled to the component's 560 x 620 view box. */
export function mapData(places: DestinationCardData[], regions: Awaited<ReturnType<typeof getRegions>>): { points: MapPoint[]; regions: MapRegion[] } {
  const index = new Map(regions.map((r, i) => [r.slug, i]));
  return {
    points: places.map((p) => [p.name.replace(/ \(.*\)/, ""), `/destinations/${p.state.slug}/${p.slug}`, Math.round((p.lng - 67.5) * 18.4), Math.round((36 - p.lat) * 20.4 + 8), index.get(p.state.region.slug) ?? 0]),
    regions: regions.map((r) => ({ slug: r.slug, name: r.name, summary: r.summary, states: r.states.map((s) => ({ slug: s.slug, name: s.shortName })) })),
  };
}
