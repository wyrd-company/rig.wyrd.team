// Shared steps for the specs of a part up close, a leg and a rack.
import type { Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";

export const LEG = (n: 1 | 2 | 3 | 4 | 5) => `/parts/leg-0${n}-${["infra", "worker", "postgres", "menagerie", "workstation"][n - 1]}/`;
export const RACKS = ["plan-build-release", "agents-search-comms", "evidence-publishing", "shell-data-infra", "workspace-commands"].map((rack) => `/parts/rack-${rack}/`);
export const PLANNING = RACKS[0];

/** A window of this size, with its names laid out for it. */
export async function fills(page: Page, width = 1280, height = 800) {
  await page.setViewportSize({ width, height });
  // The window can keep room for a scroll bar.
  await page.waitForFunction(([width, height]) => {
    const { host } = document.querySelector<TheRig>("the-rig")!, box = host.box();
    return box.width > width - 20 && box.width <= width && box.height === height && host.picture.arrived;
  }, [width, height]);
  // The names are laid out again with the next picture.
  await page.evaluate(() => new Promise((done) => {
    const rig = document.querySelector<TheRig>("the-rig")!;
    if (rig.stage!.kind === "frames") return done(null);
    rig.on("picture", () => setTimeout(done, 50));
    rig.draw();
  }));
}

export type Named = { slug: string; text: string; current: string | null; box: [left: number, top: number, right: number, bottom: number] };
/** The names on the picture, in the order Tab takes, what the control at its
 * foot lists, the marks, and where the plate begins. */
export const names = (page: Page) => page.evaluate(() => {
  const box = (el: Element) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return [left, top, right, bottom]; };
  const there = (el: Element) => el.getClientRects().length > 0;
  const { state, host } = document.querySelector<TheRig>("the-rig")!;
  const more = document.querySelector<HTMLElement>("#rig-more");
  return {
    named: [...document.querySelectorAll<HTMLElement>('.callouts > [id^="name-"]')].filter(there).map((el) => ({
      slug: el.id.slice(5), text: el.textContent, current: el.getAttribute("aria-current"), box: box(el),
    })),
    more: more && there(more) ? more.textContent : null,
    listed: more && there(more) ? [...document.querySelectorAll("#rig-more-list a")].map((el) => el.id.slice(9)) : [],
    marks: [...document.querySelectorAll<HTMLElement>(".callouts > .marker:not([hidden])")].map((el) => el.dataset.mark),
    plate: document.querySelector(".panel:not([hidden])")?.getBoundingClientRect().left ?? innerWidth,
    clear: [...document.querySelectorAll("[data-keep-clear], .picture-button")].filter(there).map(box),
    yaw: state.yaw, arrived: host.picture.arrived,
  };
}) as Promise<{ named: Named[]; more: string | null; listed: string[]; marks: string[]; plate: number; clear: Named["box"][]; yaw: number; arrived: boolean }>;

/** The pairs of boxes that touch. */
export const touching = (boxes: { slug: string; box: Named["box"] }[]) => boxes.flatMap(({ slug, box: a }, i) =>
  boxes.slice(i + 1).filter(({ box: b }) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).map((other) => `${slug} and ${other.slug}`));

/** The parts of a stop that have no room for their name on a desk's picture, in the
 * order of its list. Only a narrow window has some, and one more while the page says
 * something: that line stands on the picture there. The stop's plate lists them. */
const NO_ROOM: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  "701x501": { "/landings/own/": ["lantern-task-ownership"] },
  "701x501, told": { "/landings/own/": ["operators-and-agents", "lantern-task-ownership"] },
};
export const noRoom = (width: number, height: number, address: string, told = false): readonly string[] =>
  NO_ROOM[`${width}x${height}${told ? ", told" : ""}`]?.[address] ?? [];
