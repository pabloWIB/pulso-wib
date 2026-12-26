import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
try {
  for (const width of [390, 1366]) {
    const p = await browser.newPage({ viewport: { width, height: 820 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) =>
      r.request().url().startsWith("http://localhost:3045")
        ? r.continue()
        : r.abort(),
    );
    await p.goto("http://localhost:3045", { waitUntil: "networkidle" });
    const og = await p
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    assert.equal(
      (
        await p.request.get("http://localhost:3045" + new URL(og).pathname)
      ).headers()["content-type"],
      "image/png",
    );
    if (process.env.PREVIEW)
      await p.screenshot({
        path: process.env.PREVIEW + width + ".png",
        fullPage: true,
      });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await click("Crear cuenta");
    await click("Fetiches");
    await p.getByLabel("Buscar fantasías").fill("latex");
    await click("Látex");
    await click("Cerrar");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Probar el ritmo sin cuenta");
    await click("Estoy de acuerdo");
    await p.getByText("Explorar fantasías y fetiches").click();
    await click("Antifaz");
    await click("Preparar señal");
    assert.match(await p.locator("#cue").inputValue(), /antifaz/);
    await click("Enviar");
    await click("Iniciar ritmo");
    await click("Más ritmo");
    await p.getByText("77", { exact: false }).first().waitFor();
    await click("Más suave");
    await p.getByLabel("Mensaje", { exact: true }).fill("Hola");
    await click("Enviar mensaje");
    await p.getByText("Hola", { exact: true }).waitFor();
    await click("Parar y retirar consentimiento");
    assert.ok(await p.getByRole("button", { name: "Más ritmo" }).isDisabled());
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
