import test from "node:test";
import assert from "node:assert/strict";
import { parseLine, quoteHeader, findOriginal } from "../app/reply.mjs";

test("El autor de la cita cambia según quién abra el chat", () => {
  const a = { by: "a", text: "💬 Alex\n¿Vamos?" };
  const b = { by: "b", text: quoteHeader(parseLine(a, "b")) + "Claro" };
  for (const me of ["a", "b"]) {
    const lines = [a, b].map((m) => parseLine(m, me));
    assert.equal(lines[1].quote.self, me === "a");
    assert.equal(lines[1].quote.name, "Alex");
    assert.equal(findOriginal(lines, 1), 0);
    assert.equal(findOriginal(lines.slice(1), 0), -1);
    assert.equal(lines[1].value, "Claro");
    assert.equal(lines[1].excerpt, "Claro");
  }
});
test("Una respuesta a un mensaje propio conserva los emoji y limita el extracto", () => {
  const line = parseLine({ by: "a", text: "🌸".repeat(100) }, "a");
  const reply = parseLine({ by: "a", text: quoteHeader(line) + "Listo" }, "a");
  assert.equal(reply.quote.self, true);
  assert.equal(reply.quote.excerpt, "🌸".repeat(80) + "…");
});
