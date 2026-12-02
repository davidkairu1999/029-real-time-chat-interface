import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
class FakeBroadcastChannel {
  postMessage = vi.fn();
  addEventListener = vi.fn();
  removeEventListener = vi.fn();
  close = vi.fn();
}
beforeEach(() => vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel));
afterEach(() => vi.unstubAllGlobals());
describe("composer and fictional identity", () => {
  it("disables empty submission and sends text safely", async () => {
    render(<App />);
    const user = userEvent.setup();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "<script>demo only</script>",
    );
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(
      within(screen.getByRole("log")).getByText("<script>demo only</script>"),
    ).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveValue("");
    expect(
      screen.getByText("Published to the local browser channel."),
    ).toBeVisible();
  });
  it("supports selected fictional identities and Enter versus Shift+Enter", async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "You are chatting as" }),
      "sam",
    );
    const input = screen.getByRole("textbox", { name: "Message" });
    await user.type(input, "First line");
    await user.keyboard("{Shift>}{Enter}{/Shift}Second line");
    expect(input).toHaveValue("First line\nSecond line");
    await user.keyboard("{Enter}");
    expect(
      within(screen.getByRole("log")).getByText("Sam Rivera"),
    ).toBeVisible();
    expect(
      within(screen.getByRole("log")).getByText(/First line/),
    ).toBeVisible();
  });
  it("ignores composing Enter and reports invalid empty direct form submission", () => {
    render(<App />);
    const input = screen.getByRole("textbox", { name: "Message" });
    fireEvent.change(input, { target: { value: "Composing" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(screen.getByRole("log")).not.toHaveTextContent("Composing");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.submit(input.closest("form")!);
    expect(
      screen.getByText("Write a message between 1 and 1000 characters."),
    ).toBeVisible();
  });
});
