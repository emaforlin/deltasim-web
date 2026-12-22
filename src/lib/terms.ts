import { glossary } from '../content/landing';

type Term = (typeof glossary.terms)[number];

let counter = 0;

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const letter = '\\p{L}\\p{N}';
const longest = (term: Term): number => Math.max(...term.match.map((m) => m.length));

// Longest spelling first, so "Editor de skins" is taken before "skins" and "Dash Editor" before "dash".
const rules: { term: Term; re: RegExp }[] = [...glossary.terms]
  .sort((a, b) => longest(b) - longest(a))
  .map((term) => ({
    term,
    re: new RegExp(
      `(?<![${letter}])(${[...term.match]
        .sort((x, y) => y.length - x.length)
        .map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|')})(?![${letter}])`,
      'iu',
    ),
  }));

/**
 * `text` as HTML where the first appearance of each glossary term is a tooltip.
 * Pass the same `seen` set to every text of one section so a term is explained once there.
 * The text is escaped first, so it can go to `set:html`.
 */
export function withTerms(text: string, seen: Set<string> = new Set()): string {
  let html = escapeHtml(text);
  // A tooltip already made is parked here, so no later term is looked for inside it.
  const made: string[] = [];
  for (const { term, re } of rules) {
    if (seen.has(term.id)) continue;
    const found = re.exec(html);
    if (!found) continue;
    seen.add(term.id);
    const tipId = `tip-${term.id}-${++counter}`;
    const replacement =
      `<span class="term" tabindex="0" aria-describedby="${tipId}">${found[1]}` +
      `<span class="term__tip" role="tooltip" id="${tipId}">${escapeHtml(term.definition)}</span></span>`;
    made.push(replacement);
    html = html.slice(0, found.index) + `\u0000${made.length - 1}\u0000` + html.slice(found.index + found[0].length);
  }
  return html.replace(/\u0000(\d+)\u0000/g, (_, i: string) => made[Number(i)]);
}
