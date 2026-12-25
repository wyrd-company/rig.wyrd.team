// The two lit panes of the skills sync lantern, on its front and on its back.
const panes = [[[-20, -22], [20, -22], [17.5, -8], [-17.5, -8]], [[-16.8, -4], [16.8, -4], [14, 12], [-14, 12]]]
  .map(poly => ({ paint: "window", lit: true, out: 0.12, poly }));

// The tools as plates, from the points in design/briefs/finish-workbench.md.
// Centimetres from the plate's middle, x to the right and y up. A disc is its
// middle and radius, a box its middle, width and height, a poly its corners.
// Raised pieces are laid on in this order. One that lies on another, or behind
// the end of a cable, comes `out` further than the rest, in metres.
export const toolPlates = {
  "git-shim": {
    paint: "mustard",
    outline: [[-34, -30], [34, -30], [34, -14], [-20, 28], [-34, 28]],
    holes: [
      { poly: [[-22.5, -13], [-17.5, -13], [-17.5, 2], [-15.3, 3.6], [-13.9, 5.9], [-13.5, 8.6], [-14.3, 11.2], [-16.2, 13.2], [-18.6, 14.4], [-21.4, 14.4], [-23.8, 13.2], [-25.7, 11.2], [-26.5, 8.6], [-26.1, 5.9], [-24.7, 3.6], [-22.5, 2]] },
    ],
    raised: [
      { paint: "iron", box: [14, -22, 30, 5] },
      { paint: "brass", disc: [25, -22, 5], out: 0.12 },
    ],
  },
  "gh-shim": {
    paint: "bone",
    outline: [[34, -30], [-34, -30], [-34, -14], [20, 28], [34, 28]],
    holes: [{ box: [20, 12, 20, 4] }],
    raised: [
      { paint: "brass", disc: [19, -8, 11] },
      { paint: "iron", disc: [19, -8, 5], out: 0.12 },
      { paint: "iron", box: [-16, -22, 26, 5] },
    ],
  },
  ledger: {
    paint: "teal",
    outline: [[-36, -24], [-36, 20], [-35.7, 21.1], [-34.9, 22.1], [-31.1, 24.1], [-25.1, 25.5], [-18, 26], [-10.9, 25.5], [-4.9, 24.1], [-1.1, 22.1], [1.1, 22.1], [4.9, 24.1], [10.9, 25.5], [18, 26], [25.1, 25.5], [31.1, 24.1], [34.9, 22.1], [35.7, 21.1], [36, 20], [36, -24], [4, -28], [4, -33], [-4, -30], [-4, -28]],
    raised: [
      { paint: "bone", box: [-18, 10, 24, 3] },
      { paint: "bone", box: [-18, 1, 24, 3] },
      { paint: "bone", box: [-18, -8, 16, 3] },
      { paint: "bone", box: [18, 10, 24, 3] },
      { paint: "bone", box: [18, 1, 14, 3] },
      { paint: "iron", box: [0, -3, 3.5, 42] },
    ],
  },
  "skills-sync": {
    paint: "iron",
    // The skills cable ends on the upper pane, 0.12 out, and lies nearly flat
    // to it. This keeps the iron behind the pane 0.08 from the cable's middle.
    front: 0.035,
    outline: [[-28, -31], [28, -31], [28, -24], [24, -24], [17, 14], [22, 14], [8, 27], [6.7, 27], [6.9, 29.9], [5.7, 33], [3.2, 35.2], [0, 36], [-3.2, 35.2], [-5.7, 33], [-6.9, 29.9], [-6.7, 27], [-8, 27], [-22, 14], [-17, 14], [-24, -24], [-28, -24]],
    raised: panes,
    // The skills wire's own view sees the lantern from behind.
    behind: panes,
  },
};
