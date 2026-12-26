import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
try {
  for (const width of [320, 360, 390, 430, 820, 1024, 1366]) {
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
    assert.equal(await p.locator(".catalog").count(), 0);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Probar el ritmo sin cuenta");
    await p.getByText("Señales rápidas").click();
    assert.ok(await p.getByRole("button", { name: "Ya casi" }).isDisabled());
    await click("Estoy de acuerdo");
    const send = p.getByRole("button", { name: "Enviar", exact: true });
    const fits = (el) =>
      el.scrollWidth <= el.clientWidth + 1 &&
      el.getBoundingClientRect().right <= innerWidth &&
      el.getBoundingClientRect().height >= 44;
    assert.ok(await send.evaluate(fits));
    assert.ok(
      await p.getByRole("button", { name: "Enviar mensaje" }).evaluate(fits),
    );
    if (width <= 430) {
      const field = await p.locator("#cue").boundingBox(),
        button = await send.boundingBox();
      assert.ok(
        button.y >= field.y + field.height && button.width >= field.width - 1,
      );
    }
    if (process.env.PREVIEW)
      await p.screenshot({
        path: process.env.PREVIEW + "room-" + width + ".png",
        fullPage: true,
      });
    await p.locator("#cue").fill("Señal de prueba");
    await click("Enviar");
    await p.locator("strong").filter({ hasText: "Señal de prueba" }).waitFor();
    await click("Pedir control");
    await click("Soltar control");
    assert.equal(await p.getByText("Preferencias privadas").count(), 0);
    await p.getByText("Jugar en el chat").click();
    assert.equal(await p.locator(".tiles button").count(), 14);
    await click("Contacto");
    assert.equal(await p.locator(".tiles button").count(), 5);
    await click("Todo");
    await p.getByText("Jugar en el chat").click();
    await click("Iniciar ritmo");
    await click("Más ritmo");
    await p.getByText("77", { exact: false }).first().waitFor();
    await click("Más suave");
    for (const label of ["Más despacio, por favor", "Ya casi", "Ya me vine"]) {
      await click(label);
      await p
        .locator("strong")
        .filter({
          hasText:
            label === "Más despacio, por favor"
              ? "Jugador 1 quiere que Dani baje el ritmo"
              : label,
        })
        .waitFor();
    }
    await p.getByLabel("Mensaje", { exact: true }).fill("Hola");
    await click("Enviar mensaje");
    await p.getByText("Hola", { exact: true }).waitFor();
    const original = p.locator(".bubble").filter({ hasText: "Hola" }).first();
    await original
      .getByRole("button", { name: "Responder", exact: true })
      .click();
    await p.locator(".reply-preview").waitFor();
    await click("Cancelar respuesta");
    assert.equal(await p.locator(".reply-preview").count(), 0);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await original.scrollIntoViewIfNeeded();
    const box = await original.boundingBox();
    const x = box.x + 12,
      y = box.y + box.height / 2;
    for (const [type, dx] of [
      ["touchStart", 0],
      ["touchMove", 22],
      ["touchMove", 55],
      ["touchEnd", 0],
    ]) {
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y }],
      });
    }
    await cdp.detach();
    await p.locator(".reply-preview").waitFor();
    await p.locator("#message").fill("Respuesta de prueba");
    await click("Enviar mensaje");
    await p.locator(".chat .quoted").filter({ hasText: "Hola" }).waitFor();
    await click("Ver mensaje original");
    assert.ok(await original.evaluate((el) => el === document.activeElement));
    await p.getByLabel("Mi apodo").fill("Alex");
    await click("Pedir");
    await p.getByLabel("Petición", { exact: true }).fill("bajes el ritmo");
    await click("Enviar petición");
    await p
      .locator(".chat .request")
      .filter({ hasText: "Alex quiere que Dani baje el ritmo" })
      .last()
      .waitFor();
    await p.getByText("Jugar en el chat").click();
    await click("Antifaz");
    assert.equal(
      await p.getByLabel("Petición", { exact: true }).inputValue(),
      "pruebes el antifaz",
    );
    await click("Enviar petición");
    await p
      .locator(".chat .request")
      .filter({ hasText: "Alex quiere que Dani pruebe el antifaz" })
      .waitFor();
    await click("Parar y retirar consentimiento");
    assert.ok(await p.getByRole("button", { name: "Más ritmo" }).isDisabled());
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(width, "OK");
    await p.close();
  }
} finally {
  await browser.close();
}
