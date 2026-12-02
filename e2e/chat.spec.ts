import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { CHANNEL_NAME, MAX_HISTORY } from "../src/protocol";
const errors: string[] = [];
function observe(page: Page) {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
}
async function send(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Message", exact: true }).fill(text);
  await page.getByRole("button", { name: "Send message", exact: true }).click();
}
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  observe(page);
  await page.goto("./");
  await expect(
    page.getByText("Local channel ready", { exact: true }),
  ).toBeVisible();
});
test.afterEach(() => expect(errors).toEqual([]));
for (const width of [375, 768, 1440])
  test(`responsive live conversation and accessibility at ${width}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    const other = await context.newPage();
    observe(other);
    await other.goto("./?as=leo");
    await expect(
      other.getByText("Local channel ready", { exact: true }),
    ).toBeVisible();
    await send(
      page,
      "Morning, studio! I have a small idea for our next fictional project.",
    );
    await expect(other.getByRole("log")).toContainText("Morning, studio!");
    await send(
      other,
      "Hey Maya! Let’s build something simple, useful, and a little playful.",
    );
    await expect(page.getByRole("log")).toContainText("Hey Maya!");
    await send(
      page,
      "A tiny space to share ideas. This two-tab prototype feels like a good start.",
    );
    await send(
      other,
      "Agreed. The same browser, a shared room, and no server needed.",
    );
    await expect(page.getByRole("log")).toContainText("Agreed.");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (process.env.CAPTURE_SCREENSHOTS)
      await page.screenshot({
        path: `docs/screenshots/chat-${width}.png`,
        fullPage: true,
      });
    await other.close();
  });
test("messages travel both directions; late joiners only receive future events", async ({
  page,
  context,
}) => {
  await send(page, "Before the other tab joins");
  const other = await context.newPage();
  observe(other);
  await other.goto("./?as=leo");
  await expect(
    other.getByText("Local channel ready", { exact: true }),
  ).toBeVisible();
  await expect(other.getByRole("log")).not.toContainText(
    "Before the other tab joins",
  );
  await send(page, "A live message from Maya");
  await expect(other.getByRole("log")).toContainText(
    "A live message from Maya",
  );
  await send(other, "A live reply from Leo");
  await expect(page.getByRole("log")).toContainText("A live reply from Leo");
  await other.reload();
  await expect(other.getByRole("log")).not.toContainText(
    "A live reply from Leo",
  );
  await other.close();
});
test("runtime validation, duplicate handling, safe text and bounded history", async ({
  page,
}) => {
  await page.evaluate(
    ({ channelName }) => {
      const channel = new BroadcastChannel(channelName);
      const base = {
        version: 1,
        kind: "message",
        session: "00000000-0000-4000-8000-000000000099",
        sender: "leo",
        sentAt: "2026-12-02T12:00:00.000Z",
      };
      channel.postMessage({
        ...base,
        id: crypto.randomUUID(),
        text: "x".repeat(1001),
      });
      channel.postMessage({
        ...base,
        id: crypto.randomUUID(),
        sender: "stranger",
        text: "REJECT THIS",
      });
      const message = {
        ...base,
        id: crypto.randomUUID(),
        text: "<img src=x onerror=alert(1)>",
      };
      channel.postMessage(message);
      channel.postMessage(message);

      channel.close();
    },
    { channelName: CHANNEL_NAME, max: MAX_HISTORY },
  );
  await expect(page.getByRole("log").getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("log")).not.toContainText("REJECT THIS");
  await page.evaluate(
    ({ channelName, max }) => {
      const channel = new BroadcastChannel(channelName);
      for (let i = 0; i < max + 2; i++)
        channel.postMessage({
          version: 1,
          kind: "message",
          id: crypto.randomUUID(),
          session: "00000000-0000-4000-8000-000000000099",
          sender: "leo",
          sentAt: new Date().toISOString(),
          text: `Synthetic message ${i}`,
        });
      channel.close();
    },
    { channelName: CHANNEL_NAME, max: MAX_HISTORY },
  );
  await expect(page.getByRole("log").getByRole("listitem")).toHaveCount(
    MAX_HISTORY,
  );
  await expect(page.getByRole("log")).not.toContainText("REJECT THIS");
  await expect(
    page.getByRole("log").getByRole("listitem").first(),
  ).toContainText("Synthetic message 2");
  await page.evaluate((channelName) => {
    const c = new BroadcastChannel(channelName);
    const value = {
      version: 1,
      kind: "message",
      id: crypto.randomUUID(),
      session: "00000000-0000-4000-8000-000000000099",
      sender: "leo",
      sentAt: new Date().toISOString(),
      text: "<img src=x onerror=alert(1)>",
    };
    c.postMessage(value);
    c.postMessage(value);
    c.close();
  }, CHANNEL_NAME);
  await expect(
    page
      .getByRole("log")
      .getByText("<img src=x onerror=alert(1)>", { exact: true }),
  ).toHaveCount(1);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
});
test("typing is visible across tabs and expires without a stop event", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  observe(other);
  await other.goto("./?as=leo");
  await expect(
    other.getByText("Local channel ready", { exact: true }),
  ).toBeVisible();
  await other
    .getByRole("textbox", { name: "Message", exact: true })
    .fill("Thinking about a reply");
  await expect(
    page.getByText("Leo Park is typing…", { exact: false }),
  ).toBeVisible();
  await send(other, "Here is the reply");
  await expect(
    page.getByText("Leo Park is typing…", { exact: false }),
  ).toHaveCount(0);
  await page.evaluate((name) => {
    const c = new BroadcastChannel(name);
    c.postMessage({
      version: 1,
      kind: "typing",
      session: "00000000-0000-4000-8000-000000000098",
      sender: "sam",
      sentAt: new Date().toISOString(),
      active: true,
    });
    c.close();
  }, CHANNEL_NAME);
  await expect(
    page.getByText("Sam Rivera is typing…", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("Sam Rivera is typing…", { exact: false }),
  ).toHaveCount(0, { timeout: 6000 });
  await other.close();
});
test("keyboard sending, multiline text and maximum size", async ({ page }) => {
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to conversation" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#conversation")).toBeFocused();
  const input = page.getByRole("textbox", { name: "Message", exact: true });
  await input.focus();
  await page.keyboard.type("Line one");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("Line two");
  await expect(page.getByRole("log")).not.toContainText("Line one");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log")).toContainText("Line one");
  await expect(input).toHaveValue("");
  await input.fill("x".repeat(1100));
  expect((await input.inputValue()).length).toBe(1000);
  await expect(page.getByText("1000/1000")).toBeVisible();
});
test("unavailable BroadcastChannel stays honest and allows local-only messages", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "BroadcastChannel", { value: undefined });
  });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(
    "Cross-tab messaging is unavailable",
  );
  await send(page, "Only in this tab");
  await expect(page.getByRole("log")).toContainText("Only in this tab");
  await expect(
    page.getByText("Message added in this tab only.", { exact: true }),
  ).toBeVisible();
});
