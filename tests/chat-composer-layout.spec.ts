import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("composição integrada mantém ações alinhadas e editor responsivo", async ({
  page,
  isMobile,
}) => {
  const widths = isMobile ? [320, 390] : [768, 1024, 1440, 1920];
  for (const width of widths) {
    await page.setViewportSize({ width, height: isMobile ? 740 : 900 });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Conversar com o Reforminha" })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Conversa com o Reforminha",
    });
    const editor = dialog.getByRole("textbox");
    const send = dialog.getByRole("button", { name: "Enviar mensagem" });
    const composer = dialog.locator(".chat-md-composer");
    const toolbar = dialog.getByRole("toolbar");
    await expect(editor).toBeFocused();
    await expect(send).toBeDisabled();
    await page.evaluate(() => document.fonts.ready);
    const check = async () => {
      const [c, e, s, t] = await Promise.all([
        composer.boundingBox(),
        editor.boundingBox(),
        send.boundingBox(),
        toolbar.boundingBox(),
      ]);
      expect(c && e && s && t).toBeTruthy();
      expect(s!.width).toBeGreaterThanOrEqual(44);
      expect(s!.height).toBeGreaterThanOrEqual(44);
      expect(s!.x + s!.width).toBeLessThanOrEqual(c!.x + c!.width);
      expect(s!.y + s!.height).toBeLessThanOrEqual(c!.y + c!.height);
      expect(
        Math.abs(s!.y + s!.height / 2 - t!.y - t!.height / 2),
      ).toBeLessThanOrEqual(1);
      expect(t!.x + t!.width).toBeLessThanOrEqual(s!.x);
      expect(e!.x).toBeCloseTo(c!.x + 1, 0);
      expect(e!.width).toBeCloseTo(c!.width - 2, 0);
      expect(
        await composer.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      expect(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
    };
    await check();
    expect(
      await editor.evaluate((el) =>
        parseFloat(getComputedStyle(el).paddingLeft),
      ),
    ).toBeGreaterThanOrEqual(12);
    const emptyHeight = (await composer.boundingBox())!.height;
    await editor.fill("Mensagem de teste");
    await expect(send).toBeEnabled();
    for (let i = 0; i < 9; i++) {
      await editor.press("End");
      await editor.press("Enter");
      await editor.pressSequentially("Nova linha");
    }
    await check();
    const grownHeight = (await composer.boundingBox())!.height;
    expect(grownHeight).toBeGreaterThan(emptyHeight);
    expect(grownHeight).toBeLessThanOrEqual(emptyHeight + 65);
    if (width === 1440 || width === 390) {
      await editor.fill("Como funciona o Simples Nacional?");
      await dialog.screenshot({
        path: "test-results/chat-composer-" + width + ".png",
      });
      const result = await new AxeBuilder({ page })
        .include(".chat-md-composer")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.html),
        })),
      ).toEqual([]);
    }
  }
});
