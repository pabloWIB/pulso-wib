// The editor accepts a third-person clause or a direct request to the partner.
export function thirdPerson(raw) {
  const clause = raw
    .trim()
    .replace(/^quiero que\s+/i, "")
    .trim();
  if (!clause) return "";
  const words = clause.split(/\s+/);
  let i = 0;
  const pronouns = {
    te: "se",
    me: "le",
    lo: "lo",
    la: "la",
    se: "se",
    nos: "se",
    le: "le",
  };
  while (
    i < words.length - 1 &&
    (Object.hasOwn(pronouns, words[i].toLowerCase()) ||
      words[i].toLowerCase() === "no")
  ) {
    words[i] = pronouns[words[i].toLowerCase()] || "no";
    i++;
  }
  const verb = words[i].toLowerCase();
  words[i] =
    verb === "des"
      ? "dé"
      : verb === "estés"
        ? "esté"
        : verb === "vayas"
          ? "vaya"
          : verb.replace(/([ae])s$/, "$1");
  return words
    .join(" ")
    .replace(/\btus?\b/gi, (m) => (m.length === 3 ? "sus" : "su"))
    .replace(/\bmis?\b/gi, (m) => (m.length === 3 ? "sus" : "su"));
}
export function requestText(from, to, action) {
  return from + " quiere que " + to + " " + thirdPerson(action);
}
export function displayRequest(value, to) {
  const separator = " quiere que ";
  const pos = value.indexOf(separator);
  if (pos < 0) return value;
  const tail = value.slice(pos + separator.length);
  return requestText(value.slice(0, pos), to, tail);
}
