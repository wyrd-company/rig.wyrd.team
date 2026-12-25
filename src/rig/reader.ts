// A visitor who has gone down to the words under a stop's picture, or has chosen
// something in them, before the first stage is there. That stage takes the words
// away into the stop's plate, so it waits for them. A chunk of its own, which
// only a desk asks for: a phone's words stay where they are.

/** Whether a visitor is in a page's words: gone down to them, or with something
 * in them chosen. A page's heading has the focus only by a press or from the
 * page itself. */
function isRead(words: Element | null) {
  const chosen = getSelection(), { activeElement } = document;
  return scrollY > 0
    || (!!chosen && !chosen.isCollapsed && !!words?.contains(chosen.anchorNode))
    || (!!words?.contains(activeElement) && !activeElement!.matches("h1"));
}

/** Resolves when nobody is in the page's words, or when `signal` is aborted. */
export function wordsLeft(signal: AbortSignal) {
  return new Promise<void>((left) => {
    const heard = new AbortController();
    const look = () => {
      if (!signal.aborted && isRead(document.querySelector("[data-read]"))) return;
      heard.abort();
      left();
    };
    // Focus is on nothing while it goes from one link to the next.
    for (const event of ["scroll", "selectionchange", "focusin", "focusout"])
      document.addEventListener(event, () => setTimeout(look), { signal: heard.signal });
    signal.addEventListener("abort", look);
    look();
  });
}
