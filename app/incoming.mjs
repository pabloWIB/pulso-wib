// Supabase returns a rolling window of the last 30 messages, including on pings.
export function lastIncoming(before, after, me) {
  if (!me || !after.length || before === after) return;
  let overlap = Math.min(before.length, after.length);
  while (overlap > 0) {
    const offset = before.length - overlap;
    let i = 0;
    while (
      i < overlap &&
      before[offset + i].by === after[i].by &&
      before[offset + i].text === after[i].text
    )
      i++;
    if (i === overlap) break;
    overlap--;
  }
  for (let i = after.length - 1; i >= overlap; i--)
    if (after[i].by !== me) return after[i];
}
