// Drive the visible control, including the portalled options.
export async function choose(trigger, value) {
  await trigger.click();
  const options = trigger.page().locator('[data-slot="select-item"]');
  const target =
    typeof value === "number"
      ? options.nth(value)
      : trigger
          .page()
          .locator(
            '[data-slot="select-item"][data-value=' +
              JSON.stringify(value) +
              "]",
          );
  await target.click();
  await options.first().waitFor({ state: "hidden" });
}
