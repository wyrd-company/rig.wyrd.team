const lum = (c) => {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
export async function measure(page) {
  const REACH = 250;
  const land = await page.evaluate(() => innerWidth > innerHeight);
  const { width: vw, height: vh } = page.viewport();
  // The storyboard method samples the background under each text line with ink hidden.
  const m = await page.evaluate(
    (REACH, land) => {
      const sr = document
        .querySelector(".frame-screen")
        .getBoundingClientRect();
      const texts = [];
      const tw = document.createTreeWalker(
        document.querySelector(".frame-screen"),
        NodeFilter.SHOW_TEXT,
      );
      while (tw.nextNode()) {
        const n = tw.currentNode;
        if (!n.textContent.trim()) continue;
        const e = n.parentElement;
        const cs = getComputedStyle(e);
        if (cs.opacity === "0" || cs.visibility === "hidden") continue;
        const er = e.getBoundingClientRect();
        const hit = document.elementFromPoint(
          Math.min(er.left + 4, sr.width - 1),
          Math.min(er.top + er.height / 2, sr.height - 1),
        );
        if (hit && !e.contains(hit) && !hit.contains(e)) continue;
        const rg = document.createRange();
        rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) {
          if (
            r.width < 1 ||
            r.bottom < 0 ||
            r.top > sr.height ||
            r.right < 0 ||
            r.left > sr.width
          )
            continue;
          const clipping = e.closest(".sheet-body")?.getBoundingClientRect();
          if (
            clipping &&
            (r.top >= clipping.bottom || r.bottom <= clipping.top)
          )
            continue;
          const top = clipping ? Math.max(r.top, clipping.top) : r.top,
            bottom = clipping ? Math.min(r.bottom, clipping.bottom) : r.bottom;
          texts.push({
            t: n.textContent.trim().slice(0, 40),
            fs: parseFloat(cs.fontSize),
            col: cs.color,
            x: r.left,
            y: top,
            w: r.width,
            h: bottom - top,
            op: [
              ...(function* () {
                for (let p = e; p; p = p.parentElement)
                  yield parseFloat(getComputedStyle(p).opacity);
              })(),
            ].reduce((a, b) => a * b, 1),
          });
        }
      }
      const ctrls = [
        ...document.querySelectorAll("button, a, summary, .search"),
      ]
        .map((e) => {
          const r = e.getBoundingClientRect();
          return {
            t: (e.getAttribute("aria-label") || e.textContent)
              .trim()
              .slice(0, 30),
            w: Math.round(r.width),
            h: Math.round(r.height),
            cy: Math.round(r.top + r.height / 2),
            inline: e.matches(".sheet-body p a, .sheet-body dd a"),
            scrolls: !!e.closest(".sheet-body") && !e.closest(".fixedbar"),
          };
        })
        .filter((c) => c.w > 0);
      const over = [...document.querySelectorAll(".frame-screen *")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            e.children.length === 0 &&
            e.textContent.trim() &&
            r.width > 0 &&
            (r.right > sr.right + 0.5 || r.left < sr.left - 0.5) &&
            !e.closest(".bg")
          );
        })
        .map((e) => e.textContent.trim().slice(0, 30));
      return { texts, ctrls, over };
    },
    REACH,
    land,
  );
  // background behind text: hide text, keep halos, screenshot at 1x, sample
  const hiddenText = await page.addStyleTag({
    content:
      ".frame-screen *{color:transparent !important;-webkit-text-fill-color:transparent !important} .frame-screen svg{opacity:0}",
  });
  const b64 = await page.screenshot({ encoding: "base64" });
  const px = await page.evaluate(
    async (b64, texts) => {
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      return texts.map((t) => {
        const x = Math.max(0, Math.round(t.x)),
          y = Math.max(0, Math.round(t.y + t.h * 0.15)),
          w = Math.max(1, Math.round(Math.min(t.w, c.width - x))),
          h = Math.max(1, Math.round(Math.min(t.h * 0.7, c.height - y)));
        const d = g.getImageData(x, y, w, h).data;
        const out = [];
        for (let i = 0; i < d.length; i += 4 * 3)
          out.push([d[i], d[i + 1], d[i + 2]]);
        return out;
      });
    },
    b64,
    m.texts,
  );
  const tx = m.texts.map((t, i) => {
    const c = t.col.match(/[\d.]+/g).map(Number);
    const lt = lum(c);
    const cr = px[i]
      .map((p) => {
        const lb = lum(p);
        return (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05);
      })
      .sort((a, b) => a - b);
    const worst = cr[Math.floor(cr.length * 0.02)] ?? 21;
    return { t: t.t, fs: t.fs, contrast: +worst.toFixed(2), op: t.op };
  });
  const small = tx.filter((t) => t.fs < 14),
    low = tx.filter((t) => t.contrast < 4.5);
  const tiny = m.ctrls.filter((c) => !c.inline && (c.w < 44 || c.h < 44)),
    high = m.ctrls.filter((c) => !land && !c.scrolls && c.cy < REACH);
  await hiddenText.evaluate((el) => el.remove());
  return {
    minText: Math.min(...tx.map((t) => t.fs)),
    minContrast: Math.min(...tx.map((t) => t.contrast)),
    minTarget: Math.min(
      ...m.ctrls.filter((c) => !c.inline).map((c) => Math.min(c.w, c.h)),
    ),
    small,
    low,
    tiny,
    high,
    overflow: m.over,
  };
}
