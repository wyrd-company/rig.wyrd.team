// The layer over the picture that holds every tag: callouts, markers and their
// leaders. A tag keeps its element across layouts, so focus on it survives a
// stage being replaced.

export class Layer {
  readonly root: HTMLElement;
  private keep = new Set<string>();
  private focused: string | undefined;

  constructor(frame: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "callouts";
    frame.append(this.root);
  }

  /** Starts a layout: only what is tagged from here on is kept by `sweep`. */
  begin() {
    this.keep.clear();
    this.focused = this.root.querySelector(":focus")?.id;
  }

  tag<T extends HTMLElement>(id: string, make: () => T): T {
    this.keep.add(id);
    let el = this.root.querySelector<T>(`#${CSS.escape(id)}`);
    if (!el) {
      el = make();
      el.id = id;
      this.root.append(el);
    }
    return el;
  }

  drop(id: string) {
    this.keep.delete(id);
  }

  leader(id: string, x: number, y: number, toX: number, toY: number) {
    const line = this.tag(`leader-${id}`, () => {
      const el = document.createElement("span");
      el.className = "picture-leader";
      el.setAttribute("aria-hidden", "true");
      return el;
    });
    line.style.left = `${x}px`;
    line.style.top = `${y}px`;
    line.style.width = `${Math.hypot(toX - x, toY - y)}px`;
    line.style.transform = `rotate(${Math.atan2(toY - y, toX - x)}rad)`;
  }

  /** Takes away what was not tagged since `begin`. Gives the tag that had the
   * keyboard's focus and is gone with it, or null. */
  sweep(): string | null {
    const { focused } = this;
    for (const el of [...this.root.children]) if (!this.keep.has(el.id)) el.remove();
    return focused && !this.keep.has(focused) ? focused : null;
  }
}
