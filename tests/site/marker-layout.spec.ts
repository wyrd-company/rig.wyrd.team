import { expect, test } from "@playwright/test";
import { markerSweep, markerViewports } from "./marker-boxes.ts";

import { captionWitness } from "./caption-witness.ts";

for (const size of markerViewports) {
  test(`marker sweep with script at ${size.width} × ${size.height}`, async ({ page, request }, info) => {
    test.skip(!info.project.name.endsWith(size.width <= 700 ? "-phone" : "-desk"), "run with the matching device");
    test.setTimeout(300_000);
    await markerSweep(page, request, size, true);
  });
}

for (const { wire, width, height } of [
  { wire: "credentials", width: 320, height: 501 },
  { wire: "skills", width: 701, height: 768 },
]) {
  test(`full-caption witness for ${wire} at ${width} × ${height}`, async ({ page }, info) => {
    test.skip(!info.project.name.endsWith(width <= 700 ? "-phone" : "-desk"), "run with the matching device");
    await page.setViewportSize({ width, height });
    await page.goto(`/wires/${wire}/`);
    const layer = page.locator(".callouts");
    await expect(layer.locator(".step-marker")).toHaveCount(5);
    const { area, marks, visible } = await layer.evaluate(el => {
      const r = el.getBoundingClientRect(), plate = document.querySelector(".panel")!.getBoundingClientRect();
      const width = Math.min(r.right, plate.left > r.left ? plate.left : r.right) - r.left;
      const height = Math.min(r.bottom, plate.left > r.left ? r.bottom : plate.top) - r.top;
      const captions = [...el.querySelectorAll<HTMLElement>(".marker-label")];
      const visible = captions.filter(c => c.checkVisibility()).length;
      // Measure a separate compact copy, including any names the live site hid.
      const copy = el.cloneNode(true) as HTMLElement;
      copy.classList.add("compact-captions");
      copy.setAttribute("aria-hidden", "true");
      el.after(copy);
      const marks = [...copy.querySelectorAll<HTMLElement>(".step-marker")].map(mark => {
        mark.hidden = false;
        const label = mark.querySelector<HTMLElement>(".marker-label")!;
        label.hidden = false;
        const pin = mark.getBoundingClientRect();
        label.style.maxWidth = `${width / 2 - pin.width - 6}px`;
        const text = label.getBoundingClientRect();
        return { pin: { width: pin.width, height: pin.height }, text: { width: text.width, height: text.height } };
      });
      copy.remove();
      return { area: { width, height }, marks, visible };
    });
    expect(captionWitness(area, marks), "a legal position for every measured name").toBe(true);
    expect(visible, "the site retained every caption the independent search fitted").toBe(marks.length);
  });
}
