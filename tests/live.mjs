import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
if (process.env.PULSO_LIVE_TEST !== "yes")
  throw Error("Set PULSO_LIVE_TEST=yes to create two temporary accounts");
const env = parseEnv(
  readFileSync(process.env.PULSO_ADMIN_ENV || "../WIB/.env.local", "utf8"),
);
const local = parseEnv(readFileSync(".env.local", "utf8"));
assert.ok(
  env.NEXT_PUBLIC_SUPABASE_URL === local.NEXT_PUBLIC_SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY,
);
const admin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
).auth.admin;
const origin = "http://127.0.0.1:3056";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const ids = [],
  events = [];
let phase = "setup";
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).last().click();
async function register(width) {
  phase = "invite";
  const email = "pulso-qa-" + crypto.randomUUID() + "@example.com";
  const { data, error } = await admin.generateLink({ type: "invite", email });
  if (error) throw error;
  assert.ok(data.user.email === email);
  ids.push(data.user.id);
  phase = "signup";
  const p = await browser.newPage({
    viewport: { width, height: 850 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(10000);
  await p.addInitScript(() => {
    window.chatPops = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.chatPops++;
      return start.apply(this, args);
    };
  });
  p.on("websocket", (ws) =>
    ws.on("framereceived", ({ payload }) => {
      if (
        String(payload).includes("postgres_changes") &&
        String(payload).includes("pulso_rooms")
      )
        events.push(String(payload));
    }),
  );
  p.on("response", (r) => {
    if (r.status() >= 400)
      console.log("HTTP", new URL(r.url()).pathname, r.status());
  });
  p.on("requestfailed", (r) =>
    console.log("Network", new URL(r.url()).pathname, r.failure().errorText),
  );
  await p.goto(origin, { waitUntil: "networkidle" });
  await click(p, "Crear cuenta");
  for (const [name, v] of Object.entries({
    email,
    password: crypto.randomUUID() + "Aa2!",
    activation: data.properties.email_otp,
  }))
    await p.locator("[name=" + name + "]").fill(v);
  await p.getByRole("checkbox").check();
  await click(p, "Crear cuenta");
  await p.getByText("Tu espacio", { exact: true }).waitFor();
  console.log("Registration and login OK", width);
  return p;
}
try {
  const a = await register(390),
    b = await register(430);
  phase = "create";
  await a.getByLabel("Nombre de sala").fill("QA temporal");
  await click(a, "Crear sala");
  await click(a, "Copiar invitación");
  await a.getByText("Enlace copiado").waitFor();
  const link = await a.evaluate(() => navigator.clipboard.readText());
  assert.ok(link.startsWith(origin + "/#"));
  phase = "join";
  await b.goto(link, { waitUntil: "networkidle" });
  await b.waitForFunction(
    () =>
      document.querySelector('[aria-label="Invitación"]')?.value.length === 36,
  );
  await click(b, "Unirme");
  await b.getByText("Ambos en línea").waitFor();
  await a.getByText("Ambos en línea").waitFor();
  console.log("Room and invite OK");
  phase = "consent";
  for (const p of [a, b]) await click(p, "Estoy de acuerdo");
  await click(a, "Iniciar ritmo");
  await b.getByText("Pausar").waitFor();
  await click(b, "Más ritmo");
  await a.locator(".tempo div").filter({ hasText: "77" }).waitFor();
  console.log("Consent, play and BPM OK");
  phase = "background";
  await b.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await b.waitForTimeout(17000);
  await b.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await a.getByText("Pausar").waitFor();
  await b.getByText("Pausar").waitFor();
  phase = "resume";
  await click(b, "Salir");
  await click(b, "QA temporal");
  await b.getByText("Pausar").waitFor();
  await b.locator(".tempo div").filter({ hasText: "77" }).waitFor();
  console.log("Background and re-entry OK");
  phase = "pause";
  await click(b, "Pausar");
  await a.getByText("Iniciar ritmo").waitFor();
  await click(b, "Iniciar ritmo");
  await a.getByText("Pausar").waitFor();
  phase = "chat";
  for (const [from, to, v] of [
    [a, b, "QA uno"],
    [b, a, "QA dos"],
  ]) {
    await from.getByLabel("Mensaje", { exact: true }).fill(v);
    await click(from, "Enviar mensaje");
    await to.getByText(v, { exact: true }).waitFor();
  }
  console.log("Chat both ways OK");
  for (const p of [a, b]) await p.waitForFunction(() => window.chatPops === 1);
  phase = "request";
  await a.getByLabel("Mi apodo").fill("Alex");
  await click(a, "Pedir");
  await a.getByLabel("Petición", { exact: true }).fill("bajes el ritmo");
  await click(a, "Enviar petición");
  await b
    .locator(".chat .request")
    .filter({ hasText: "Alex quiere que Jugador 2 baje el ritmo" })
    .waitFor();
  await b.waitForFunction(() => window.chatPops === 3);
  await click(a, "Silenciar chat");
  await click(b, "Más tarde");
  await a.locator(".chat p").filter({ hasText: "Más tarde" }).waitFor();
  await b.locator(".tempo div").filter({ hasText: "77" }).waitFor();
  console.log("Request and answer OK");
  phase = "signal";
  await b.getByText("Señales rápidas").click();
  await click(b, "Ya casi");
  await a.locator("strong").filter({ hasText: "Ya casi" }).waitFor();
  await a.locator(".chat p").filter({ hasText: "Ya casi" }).waitFor();
  assert.equal(await a.evaluate(() => window.chatPops), 1);
  assert.equal(await b.evaluate(() => window.chatPops), 3);
  await click(a, "Activar sonido del chat");
  await a.waitForFunction(() => window.chatPops === 2);
  console.log("Single, double and muted chat alerts OK");
  phase = "quoted reply";
  await b
    .locator(".bubble")
    .filter({ hasText: "QA uno" })
    .first()
    .getByRole("button", { name: "Responder", exact: true })
    .click();
  await b.locator("#message").fill("Respuesta QA");
  await click(b, "Enviar mensaje");
  const result = a.locator(".bubble").filter({ hasText: "Respuesta QA" });
  await result.locator(".quoted").filter({ hasText: "QA uno" }).waitFor();
  assert.equal(await result.locator(".quoted b").innerText(), "Tú");
  await result.getByRole("button", { name: "Ver mensaje original" }).click();
  await a.waitForFunction(() => window.chatPops === 3);
  console.log("Quote and notification OK");
  if (await a.getByRole("button", { name: "Pedir control" }).count()) {
    phase = "turns";
    await b.getByLabel("Mi apodo").fill("Dani");
    await click(a, "Pedir control");
    await click(b, "Aceptar control");
    await a.getByText("Tienes el control del ritmo").waitFor();
    assert.ok(await b.getByRole("button", { name: "Más ritmo" }).isDisabled());
    await click(b, "Pausar");
    await click(b, "Recuperar control compartido");
    await click(b, "Iniciar ritmo");
    await click(a, "Pedir");
    await a.getByLabel("Petición", { exact: true }).fill("Me digas tu nombre");
    await click(a, "Enviar petición");
    for (const p of [a, b])
      await p
        .locator(".chat .request")
        .filter({ hasText: "Alex quiere que Dani le diga su nombre" })
        .waitFor();
    console.log("Control and names OK");
  } else console.log("Control migration pending");
  phase = "stop";
  await click(a, "Parar y retirar consentimiento");
  await b.getByText("Estoy de acuerdo").waitFor();
  console.log("Signals and stop OK");
  phase = "close";
  a.once("dialog", (d) => d.accept());
  await click(a, "Cerrar sala para ambos");
  await b.getByText("Tu espacio", { exact: true }).waitFor();
  console.log("Close OK, realtime frames", events.length);
  phase = "websocket";
  assert.ok(events.some((e) => e.includes("QA dos")));
} catch (e) {
  console.error("Failed", phase, e.name, e.code || e.status || "");
  process.exitCode = 1;
} finally {
  await browser.close();
  for (const id of ids) {
    const { error } = await admin.deleteUser(id);
    if (error) {
      console.error("cleanup failed", error.code);
      process.exitCode = 1;
    } else console.log("Temporary account removed");
  }
}
