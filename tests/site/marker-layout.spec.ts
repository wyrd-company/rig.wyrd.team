import { markerProblems } from "./marker-boxes.ts";
import { expect, test } from "@playwright/test";
import { ready, setOf } from "./helpers.ts";
import type { FramesStage } from "../../src/rig/frames-stage.ts";

test("every destination keeps its markers and labels inside the uncovered picture and apart", async ({ page, request }) => {
  test.setTimeout(240_000);
  await page.goto("/");
  const href = await page.locator("the-rig").getAttribute("data-rig");
  const { shots } = await (await request.get(href!)).json();
  const set = setOf(page);
  expect(Object.keys(shots)).toHaveLength(218);
  for (const [address, sets] of Object.entries(shots)) {
    const [shot, marks] = (sets as Record<string, [string, string[]]>)[set];
    if (address.includes("#")) await page.goto("about:blank");
    await page.goto(address);
    await ready(page);
    await page.waitForFunction(shot => document.querySelector(".frames-stage")?.getAttribute("data-shot") === shot, shot);
    const membership = await page.evaluate(({ marks }) => {
      const rig = document.querySelector("the-rig") as unknown as { host: { stage: FramesStage } };
      const markers = [...document.querySelectorAll<HTMLElement>(".callouts .marker")];
      const expected = marks.filter(name => {
        const fix = rig.host.stage.where(name);
        return fix && fix.seen !== "covered";
      });
      return { present: markers.map(el => el.dataset.mark), expected };
    }, { marks });
    expect(membership.present, address).toEqual(membership.expected);
    const problems = await page.locator(".callouts").evaluate(markerProblems, set);
    expect.soft(problems, set + " " + address).toEqual([]);
  }
});
