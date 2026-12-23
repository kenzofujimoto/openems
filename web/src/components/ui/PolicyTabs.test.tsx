import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PolicyTabs } from "./PolicyTabs";

it("keeps panel values across arrow, Home, End and pointer navigation", async () => {
  const user = userEvent.setup();
  render(<PolicyTabs labels={["First", "Middle", "Last"]}>
    <input aria-label="Draft" />
    <p>Other options</p>
    <p>Advanced</p>
  </PolicyTabs>);
  const first = screen.getByRole("tab", { name: "First", selected: true });
  await user.type(screen.getByRole("textbox"), "draft");
  first.focus();
  await user.keyboard("{ArrowLeft}");
  expect(screen.getByRole("tab", { name: "Last", selected: true })).toHaveFocus();
  expect(screen.getByRole("tabpanel", { name: "Last" })).toHaveTextContent("Advanced");
  expect(screen.queryByRole("textbox")).toBeNull();
  await user.keyboard("{ArrowRight}");
  expect(first).toHaveFocus();
  await user.click(screen.getByRole("tab", { name: "Middle" }));
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Other options");
  await user.keyboard("{End}{Home}");
  expect(first).toHaveFocus();
  expect(screen.getByRole("textbox")).toHaveValue("draft");
});
