import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { db } from "@/lib/db";
import { buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 86400;
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Image Credits", description: "Photographers and licences for the images on this site.", path: "/image-credits", noindex: true });

export default async function Credits() {
  const rows = await db.mediaAsset.findMany({ where: { license: { not: "" } }, orderBy: { alt: "asc" } });
  return (
    <div className="wrap pb-16 pt-5"><Breadcrumbs items={[{ label: "Image credits", href: "/image-credits" }]} /><h1 className="mt-3">Image credits</h1>
      <p className="lede mb-8 mt-2">Photos come from Wikimedia Commons and are used under the licence shown. They have been resized and cropped. Number plates and contact details are blurred on vehicle photos.</p>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Image credits"><table><thead><tr><th scope="col">Photo</th><th scope="col">Photographer</th><th scope="col">Licence</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><td><a href={r.sourceUrl} className="link" rel="noopener">{r.alt}</a></td><td>{r.author}</td><td>{r.licenseUrl ? <a href={r.licenseUrl} className="link" rel="noopener license">{r.license}</a> : r.license}</td></tr>)}</tbody></table></div></div>
  );
}
