// The parts a stop does not tag over its picture, behind the control that says
// how many more there are: a sheet over the phone's picture, or a disclosure in
// the words where the window is too narrow for a picture with tags.

export class More {
  /** The words now shown. */
  private article: Element | null = null;
  private sheet: { home: HTMLElement; button: HTMLButtonElement; dialog: HTMLDialogElement } | null = null;
  private hadFocus = false;

  /** `ask` is called when the visitor opens or closes it: the navigator owns
   * the history entry that goes with it. */
  constructor(private frame: HTMLElement, private ask: (open: boolean) => void) {}

  /** The sheet's dialog while it is open. */
  get open(): HTMLDialogElement | null {
    return this.sheet?.dialog.open ? this.sheet.dialog : null;
  }

  /** The button where the sheet lists parts the picture never tags: it is there on every crop. */
  get permanent(): HTMLButtonElement | null {
    return this.sheet?.dialog.querySelector("li:not([data-tag])") ? this.sheet.button : null;
  }

  /** The parts the phone's picture tags, where these words name them. */
  get primary(): string[] | undefined {
    return this.article?.querySelector<HTMLElement>("[data-phone-callouts]")?.dataset.phoneCallouts?.split(" ");
  }

  /** The words are about to be replaced: close, and put their list back. */
  leave() {
    this.set(false);
    if (!this.sheet) return;
    // The previous article can still be read behind a part's panel.
    const { home, button, dialog } = this.sheet;
    const details = home.querySelector("details")!;
    this.list(new Set());
    details.append(dialog.querySelector("ul")!);
    details.hidden = button.hidden;
    button.hidden = true;
    home.append(button);
    this.sheet = null;
    this.hadFocus = false;
  }

  /** Upgrade the reading page's disclosure using the same list of plain links. */
  take(article: Element) {
    this.article = article;
    const narrow = article.querySelector<HTMLDetailsElement>(".narrow-callouts");
    if (narrow) narrow.querySelector("summary")!.onclick = event => {
      event.preventDefault();
      this.ask(!narrow.open);
    };
    const home = article.querySelector<HTMLElement>("[data-phone-callouts]");
    const dialog = home?.querySelector("dialog");
    if (!home || !dialog?.showModal) return;
    const details = home.querySelector("details")!;
    const button = home.querySelector<HTMLButtonElement>(".more-button")!;
    const list = details.querySelector("ul")!;
    const first = list.querySelector("li:not([hidden]) a");
    first?.setAttribute("autofocus", "");
    dialog.append(list);
    details.hidden = true;
    button.hidden = !first;
    // A layout that hides the focused invoker drops focus without moving it,
    // so remember that it held focus until the reader moves on.
    button.onfocus = () => { this.hadFocus = true; };
    button.onblur = event => {
      if (event.relatedTarget || button.getClientRects().length) this.hadFocus = false;
    };
    button.onclick = () => {
      button.focus({ preventScroll: true });
      this.ask(true);
    };
    dialog.querySelector("button")!.onclick = () => this.ask(false);
    dialog.oncancel = event => {
      event.preventDefault();
      this.ask(false);
    };
    this.sheet = { home, button, dialog };
  }

  /** Open the sheet only where its invoker is visible. Report its actual state. */
  set(open: boolean): boolean {
    const narrow = this.article?.querySelector<HTMLDetailsElement>(".narrow-callouts");
    if (narrow) {
      narrow.open = open && !!narrow.getClientRects().length;
      if (narrow.open) return true;
    }
    if (!this.sheet) return false;
    const { button, dialog } = this.sheet;
    if (open && !dialog.open && button.getClientRects().length) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      dialog.querySelector('[role="status"]')!.replaceChildren();
    }
    button.setAttribute("aria-expanded", String(dialog.open));
    return dialog.open;
  }

  /** The fixed overflow and any tags crowded out by the crop share one sheet. */
  list(blocked: Set<string>) {
    if (!this.sheet) return;
    const { button, dialog } = this.sheet;
    const tags = dialog.querySelectorAll<HTMLElement>("li[data-tag]");
    if (!tags.length) return;
    for (const row of tags) row.hidden = !blocked.has(row.dataset.tag!);
    const links = dialog.querySelectorAll<HTMLAnchorElement>("li:not([hidden]) a");
    dialog.querySelector("[autofocus]")?.removeAttribute("autofocus");
    if (links.length) links[0].autofocus = true;
    button.hidden = !links.length;
    button.textContent = `${links.length} more here`;
  }

  /** The crop now has room for every tag: an open sheet has nothing to list. */
  closeIfEmpty() {
    if (this.sheet?.dialog.open && this.sheet.button.hidden) this.close();
  }

  /** Only the invoker moves between the reading page and the phone picture.
   * The dialog and its focused link keep their place through a rotation. */
  dock(phone: boolean) {
    if (!this.sheet) return;
    const { home, button, dialog } = this.sheet;
    const parent = phone ? this.frame : home;
    const active = document.activeElement;
    const focused = active === button || (this.hadFocus && (!active || active === document.body));
    if (!focused) this.hadFocus = false;
    if (button.parentElement !== parent) parent.append(button);
    if (focused && (document.activeElement !== button || !button.getClientRects().length)) {
      const shown = button.getClientRects().length ? button : this.article!.querySelector<HTMLElement>("h1[tabindex]");
      if (shown !== button) this.hadFocus = false;
      shown?.focus({ preventScroll: true });
    }
    if (dialog.open && !button.getClientRects().length) this.close();
  }

  private close() {
    this.set(false);
    this.ask(false);
  }
}
