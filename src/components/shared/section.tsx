import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Heading({ title, subtitle, href, linkLabel, dark, as: Tag = "h2", id }: { title: string; subtitle?: string; href?: string; linkLabel?: string; dark?: boolean; as?: "h1" | "h2"; id?: string }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <Tag id={id} className={cn(dark && "text-white")}>{title}</Tag>
        {subtitle && <p className={cn("mt-2 lede", dark && "text-white/80")}>{subtitle}</p>}
      </div>
      {href && <Link href={href} className={cn("inline-flex min-h-11 items-center gap-1.5 font-bold hover:underline", dark ? "text-white" : "text-teal-dark")}>{linkLabel}<ArrowRight className="size-4" aria-hidden /></Link>}
    </div>
  );
}
