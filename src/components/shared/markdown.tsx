import Link from "next/link";
import { Fragment } from "react";

/**
 * Small, safe Markdown subset: headings, paragraphs, lists, tables, quotes, bold and links.
 * Output is React nodes, never raw HTML, so stored content cannot inject scripts.
 */
export const headingId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const headings = (md: string) => [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\))/g).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) return link[2].startsWith("/") ? <Link key={i} href={link[2]} className="link">{link[1]}</Link> : <a key={i} href={link[2]} className="link" rel="noopener">{link[1]}</a>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function Markdown({ source }: { source: string }) {
  return (
    <div className="prose-site">
      {source.trim().split(/\n\s*\n/).map((block, i) => {
        const lines = block.split("\n");
        if (block.startsWith("### ")) return <h3 key={i}>{inline(block.slice(4))}</h3>;
        if (block.startsWith("## ")) return <h2 key={i} id={headingId(block.slice(3))}>{inline(block.slice(3))}</h2>;
        if (lines.every((l) => /^[-*] /.test(l))) return <ul key={i}>{lines.map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}</ul>;
        if (lines.every((l) => l.startsWith("> "))) return <blockquote key={i}>{inline(lines.map((l) => l.slice(2)).join(" "))}</blockquote>;
        if (lines.length > 2 && lines[0].startsWith("|") && /^\|[\s|:-]+\|$/.test(lines[1])) {
          const head = cells(lines[0]);
          return (
            <div key={i} className="table-scroll" tabIndex={0} role="region" aria-label={`Table: ${head.filter(Boolean).join(", ")}`}>
              <table>
                <thead><tr>{head.map((c, k) => (c ? <th key={k} scope="col">{inline(c)}</th> : <td key={k} />))}</tr></thead>
                <tbody>{lines.slice(2).map((r, k) => <tr key={k}>{cells(r).map((c, n) => <td key={n}>{inline(c)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        return <p key={i}>{inline(lines.join(" "))}</p>;
      })}
    </div>
  );
}
