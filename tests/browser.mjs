import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
    const preview = await p.request.get(
      "http://localhost:3045" + new URL(og).pathname,
    );
    assert.equal(preview.headers()["content-type"], "image/png");
    assert.deepEqual(
      await preview.body(),
      readFileSync("app/opengraph-image.png"),
    );
    assert.doesNotMatch(await p.locator("footer").innerText(), /WIB|PULSO/);
    assert.equal(await p.getByText("Contacto", { exact: true }).count(), 0);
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
    assert.ok(await p.getByRole("button", { name: "Ya casi" }).isDisabled());
    await click("Estoy de acuerdo");
    await p.getByText("Explorar fantasías y fetiches").click();
    await click("Contacto");
    for (const label of [
      "Subir el prepucio",
      "Bajar el prepucio",
      "Tocar el glande",
      "Tocar el ano",
      "Dedear el ano",
    ]) {
      await click(label);
      await click("Preparar señal");
      assert.match(await p.locator("#cue").inputValue(), /^¿/);
    }
    await click("Todo");
    await click("Antifaz");
    await click("Preparar señal");
    assert.match(await p.locator("#cue").inputValue(), /antifaz/);
    await click("Enviar");
    await click("Iniciar ritmo");
    await click("Más ritmo");
    await p.getByText("77", { exact: false }).first().waitFor();
    await click("Más suave");
    for (const label of ["Más despacio, por favor", "Ya casi", "Ya me vine"]) {
      await click(label);
      await p.locator("strong").filter({ hasText: label }).waitFor();
    }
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
