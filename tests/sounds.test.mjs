import test from "node:test";
import assert from "node:assert/strict";
import { lastIncoming } from "../app/incoming.mjs";
test("Avisos solo para mensajes nuevos de la pareja", () => {
  const a = { by: "a", text: "Hola" },
    b = { by: "b", text: "Hola" };
  assert.equal(lastIncoming([], [a], "a"), undefined);
  assert.equal(lastIncoming([b], [{ ...b }], "a"), undefined);
  assert.equal(lastIncoming([b], [b, b], "a"), b);
  assert.equal(lastIncoming([a], [a, b, a], "a"), b);
  const full = Array.from({ length: 30 }, (_, i) => ({
    by: "b",
    text: String(i),
  }));
  assert.equal(lastIncoming(full, [...full.slice(1), a], "a"), undefined);
  assert.equal(lastIncoming(full, [...full.slice(1), b], "a"), b);
  assert.equal(lastIncoming(full, [], "a"), undefined);
});
