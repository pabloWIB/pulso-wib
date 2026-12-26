// A compact, non-recursive quote fits inside the existing 400 character field.
export function parseLine({ by, text }, me) {
  const directed = text.startsWith("✦ → ");
  if (directed) text = "✦ " + text.slice(4);
  const self = by === me;
  const request = text.startsWith("✦ ");
  const named = text.match(/^💬 ([^\n]{1,20})\n([\s\S]+)$/u);
  const name =
    named?.[1] ||
    (request ? text.slice(2).split(" quiere que ")[0].slice(0, 20) : "");
  const body = request ? text.slice(2) : named?.[2] || text;
  const parts =
    !request && body.match(/^↩([01])([^\n]{0,20})\n([^\n]{1,81})\n([\s\S]+)$/u);
  const quote = parts
    ? {
        self: parts[1] === "1" ? self : !self,
        name: parts[2],
        excerpt: parts[3],
      }
    : null;
  const value = parts ? parts[4] : body;
  const chars = Array.from(value.replace(/\s+/g, " ").trim());
  const excerpt = chars.slice(0, 80).join("") + (chars.length > 80 ? "…" : "");
  return { self, request, name, quote, excerpt, value, directed };
}
export function quoteHeader(line) {
  return line
    ? "↩" + (line.self ? "1" : "0") + line.name + "\n" + line.excerpt + "\n"
    : "";
}
export function findOriginal(lines, index) {
  const q = lines[index].quote;
  if (q)
    for (let i = index - 1; i >= 0; i--) {
      const l = lines[i];
      if (l.self === q.self && l.name === q.name && l.excerpt === q.excerpt)
        return i;
    }
  return -1;
}
