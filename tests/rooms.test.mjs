import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
test("invitación, RLS, consentimiento, desconexión y cierre", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create publication supabase_realtime;`);
    const sql = readFileSync("supabase/pulso.sql", "utf8");
    await db.exec(sql);
    await db.exec(sql);
    const [a, b, c] = Array.from({ length: 3 }, () => crypto.randomUUID());
    for (let id of [a, b, c])
      await db.query("insert into auth.users values($1)", [id]);
    const as = async (id) =>
      db.exec(`set role authenticated; set test.uid='${id}'`);
    let room = null;
    async function act(op, v = "") {
      return (
        await db.query("select public.pulso_action($1,$2,$3) as r", [
          op,
          room,
          v,
        ])
      ).rows[0].r.data;
    }
    await as(a);
    room = (await act("create", "Luna")).id;
    await assert.rejects(act("play"));
    await as(b);
    await act("join");
    await act("ready");
    await as(c);
    await assert.rejects(act("join"));
    await assert.rejects(act("chat", "hola"));
    assert.equal((await db.query("select * from pulso_rooms")).rows.length, 0);
    await as(a);
    await assert.rejects(db.exec("update pulso_rooms set guest_ok=true"));
    await act("ready");
    assert.equal((await act("alias", "Alex")).host_alias, "Alex");
    assert.equal((await act("request_control")).requested_by, a);
    await assert.rejects(act("grant_control"));
    await as(b);
    await assert.rejects(act("request_control"));
    assert.equal((await act("alias", "Dani")).guest_alias, "Dani");
    assert.equal((await act("grant_control")).controller, a);
    await assert.rejects(act("tempo", "90"));
    await assert.rejects(act("play"));
    await as(a);
    assert.equal((await act("tempo", "90")).bpm, 90);
    await act("play");
    await as(b);
    assert.equal((await act("pause")).started, null);
    assert.equal((await act("share_control")).controller, null);
    await act("request_control");
    await as(a);
    assert.equal((await act("grant_control")).controller, b);
    assert.equal((await act("stop")).controller, null);
    await act("ready");
    await as(b);
    await act("ready");
    await as(a);
    assert.ok((await act("play")).started);
    await as(b);
    assert.equal((await act("tempo", "999")).bpm, 180);
    assert.equal((await act("chat", "Hola")).messages.length, 1);
    assert.equal((await act("stop")).host_ok, false);
    await act("ready");
    await as(a);
    await act("ready");
    const playing = await act("play");
    await db.exec(
      "reset role; update pulso_rooms set guest_seen=now()-interval '20 seconds'",
    );
    await as(a);
    assert.equal((await act("ping")).started, playing.started);
    assert.equal((await act("tempo", "85")).bpm, 85);
    await act("cue", "Seguimos");
    await as(b);
    const resumed = await act("join");
    assert.equal(resumed.started, playing.started);
    assert.equal(resumed.bpm, 85);
    assert.equal(resumed.cue, "Seguimos");
    assert.ok(resumed.host_ok && resumed.guest_ok);
    await act("stop");
    await as(a);
    const stopped = await act("join");
    assert.equal(stopped.started, null);
    assert.ok(!stopped.host_ok && !stopped.guest_ok);
    await assert.rejects(act("play"));
    assert.deepEqual((await act("close")).messages, []);
    await assert.rejects(act("join"));
  } finally {
    await db.close();
  }
});
