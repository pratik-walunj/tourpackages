import { FInput } from "@/components/ui/action-form";

export const MediaFields = ({ m }: { m?: { alt: string; title: string; author: string; license: string; licenseUrl: string; sourceUrl: string } }) => (
  <div className="grid items-start gap-4 sm:grid-cols-2">
    <FInput name="alt" label="Description" hint="Read aloud to people who cannot see the image" defaultValue={m?.alt} className="sm:col-span-2" />
    <FInput name="author" label="Photographer" optional defaultValue={m?.author} /><FInput name="license" label="Licence" optional defaultValue={m?.license} />
    <FInput name="licenseUrl" label="Licence link" optional defaultValue={m?.licenseUrl} /><FInput name="sourceUrl" label="Source link" optional defaultValue={m?.sourceUrl} /><FInput name="title" label="Title" optional defaultValue={m?.title} />
  </div>
);
