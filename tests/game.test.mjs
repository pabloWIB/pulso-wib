import test from "node:test";
import assert from "node:assert/strict";
import { requestText, displayRequest } from "../app/game.mjs";
import { parseLine } from "../app/reply.mjs";
test("Ambas personas leen la misma petición y se adapta la frase anterior", () => {
  const value = requestText("Alex", "Dani", "Me digas tu nombre");
  assert.equal(value, "Alex quiere que Dani le diga su nombre");
  assert.equal(
    displayRequest("Alex quiere que Te relajes", "Dani"),
    "Alex quiere que Dani se relaje",
  );
  assert.equal(
    requestText("Dani", "Alex", "bajes el ritmo"),
    "Dani quiere que Alex baje el ritmo",
  );
  for (const id of ["a", "b"]) {
    const line = parseLine({ by: "a", text: "✦ → " + value }, id);
    assert.equal(line.value, value);
    assert.equal(line.name, "Alex");
    assert.ok(line.request && line.directed);
  }
});
