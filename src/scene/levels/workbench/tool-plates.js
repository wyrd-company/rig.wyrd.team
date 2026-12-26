// The two lit panes of the skills sync lantern, on its front and on its back.
const panes = [[[-20, -22], [20, -22], [17.5, -8], [-17.5, -8]], [[-16.8, -4], [16.8, -4], [14, 12], [-14, 12]]]
  .map(poly => ({ paint: "window", lit: true, out: 0.12, poly }));

// The tools as plates, from the points in design/briefs/finish-workbench.md.
// Centimetres from the plate's middle, x to the right and y up. A disc is its
// middle and radius, a box its middle, width and height, a poly its corners.
// Raised pieces are laid on in this order. One that lies on another, or behind
// the end of a cable, comes `out` further than the rest, in metres. One that
// the hanger holds starts `from` it, and the hanger then goes down to `hang`.
// `at` is the point a tool is called out at, where the usual one is in a gap.
// `flats` marks an outline whose corners are meant, though it goes round. `sides`
// is for a disc that is under 12 pixels in radius wherever it is painted.
export const toolPlates = {
  // Planning, build and release.
  beholder: {
    paint: "teal",
    flats: true,
    outline: [[-31, 0], [-15, 22], [0, 28], [25, 13], [32, 0], [12, -16], [9, -36], [-5, -39], [-7, -17]],
    raised: [
      { paint: "iron", disc: [-2, 4, 12] },
      { paint: "leaflight", disc: [-2, 4, 5], out: 0.12 },
    ],
  },
  gh: {
    paint: "oxide",
    outline: [[-28, -26], [-28, 24], [16, 24], [30, 13], [30, -25]],
    raised: [
      { paint: "iron", box: [0, 2, 40, 10] },
      { paint: "brass", box: [-20, -24, 6, 6] },
      { paint: "brass", box: [-10, -24, 6, 6] },
      { paint: "brass", box: [0, -24, 6, 6] },
      { paint: "brass", box: [10, -24, 6, 6] },
      { paint: "brass", box: [20, -24, 6, 6] },
    ],
  },
  gitpr: {
    paint: "mustard",
    outline: [[-25, -32], [-25, -18], [-4, 4], [-22, 20], [-13, 30], [10, 11], [22, 25], [30, 16], [-10, -32]],
    raised: [
      { paint: "iron", disc: [-14, -24, 5], sides: 8 },
      { paint: "iron", disc: [-14, 22, 5], sides: 8 },
      { paint: "iron", disc: [24, 18, 5], sides: 8 },
    ],
  },
  intentional: {
    paint: "bone",
    flats: true,
    outline: [[-30, -25], [-30, 18], [-18, 32], [13, 32], [29, 16], [29, -22], [0, -33]],
    holes: [{ disc: [0, 22, 4.5] }],
    raised: [
      { paint: "oxide", box: [0, 4, 34, 4] },
      { paint: "oxide", box: [0, -6, 34, 4] },
      { paint: "oxide", box: [-6, -16, 22, 4] },
    ],
  },
  "kanban-md": {
    paint: "mustard",
    at: [0, -14],
    outline: [[-32, -23], [-32, 24], [31, 24], [31, -23]],
    holes: [
      { box: [-19, 2, 12, 32] },
      { box: [0, 6, 12, 24] },
      { box: [19, 10, 12, 16] },
    ],
    raised: [
      { paint: "bone", box: [-19, 14, 14, 6] },
      { paint: "oxide", box: [0, 14, 14, 6] },
      { paint: "teal", box: [19, 14, 14, 6] },
    ],
  },
  lefthook: {
    paint: "slate",
    outline: [[-15, 32], [2, 34], [2, 1], [22, -8], [30, 10], [30, -15], [16, -30], [-12, -20]],
    raised: [
      { paint: "brass", disc: [-6, 24, 4] },
      { paint: "iron", box: [-6, 8, 8, 4] },
    ],
  },
  pipx: {
    paint: "teal",
    outline: [[-28, -20], [-18, 10], [-18, 27], [20, 27], [16, 7], [27, -22], [0, -31]],
    raised: [
      { paint: "bone", box: [0, -4, 26, 24] },
      { paint: "iron", box: [0, -4, 14, 12], out: 0.12 },
    ],
  },
  prettier: {
    paint: "oxide",
    outline: [[-30, 20], [30, 20], [19, 6], [19, -24], [10, -29], [10, 2], [0, 2], [0, -30], [-8, -31], [-8, 2], [-17, 2], [-17, -25], [-27, -20]],
    raised: [
      { paint: "bone", box: [0, 15, 46, 4] },
    ],
  },
  rumdl: {
    paint: "mustard",
    flats: true,
    outline: [[-29, 24], [13, 24], [29, 8], [29, -19], [19, -28], [10, -19], [0, -28], [-10, -19], [-19, -28], [-29, -19]],
    raised: [
      { paint: "iron", box: [-7, 13, 30, 4] },
      { paint: "iron", box: [-7, 4, 30, 4] },
      { paint: "iron", box: [-11, -5, 22, 4] },
      { paint: "oxide", disc: [19, -6, 5] },
    ],
  },
  "go-task": {
    paint: "bone",
    flats: true,
    outline: [[-27, -13], [-21, 18], [-9, 31], [20, 24], [31, 2], [17, -26], [-9, -29]],
    raised: [
      { paint: "iron", disc: [0, 0, 14] },
      { paint: "bone", poly: [[-5, -8], [-5, 8], [9, 0]], out: 0.12 },
    ],
  },
  toha: {
    paint: "mustard",
    outline: [[-30, -28], [-30, 30], [29, -28]],
    holes: [{ poly: [[-20, -18], [-20, 2], [2, -18]] }],
    raised: [
      { paint: "iron", box: [-26, -10, 3, 22] },
    ],
  },
  uv: {
    paint: "slate",
    flats: true,
    outline: [[-29, 29], [-15, 28], [-6, -12], [6, -12], [19, 27], [30, 20], [16, -24], [-5, -30], [-19, -19]],
    raised: [
      { paint: "bone", box: [-19, 18, 9, 4] },
      { paint: "bone", box: [20, 16, 9, 4] },
      { paint: "brass", disc: [0, -20, 5] },
    ],
  },
  boat: {
    paint: "teal",
    outline: [[-36, 8], [-14, 8], [-10, 25], [13, 24], [17, 9], [36, 14], [22, -17], [-19, -21]],
    raised: [
      { paint: "bone", box: [0, -2, 50, 4] },
      { paint: "window", box: [2, 14, 12, 8] },
    ],
  },

  // Agent tools, search and communication.
  "deck-horn": {
    paint: "brass",
    outline: [[-34, -8], [-34, 8], [-16, 8], [6, 14], [26, 30], [34, 30], [34, -30], [26, -30], [6, -14], [-16, -8]],
    raised: [
      { paint: "iron", box: [30, 0, 5, 56] },
      { paint: "iron", box: [-28, 0, 5, 20] },
    ],
  },
  ntfy: {
    paint: "mustard",
    outline: [[-32, -20], [-32, -14], [-23, -6], [-21, 8], [-19.7, 13.5], [-18, 18.8], [-14.9, 23.4], [-10.6, 27], [-5.5, 29.2], [0, 30], [5.5, 29.2], [10.6, 27], [14.9, 23.4], [18, 18.8], [19.7, 13.5], [23, -6], [32, -14], [32, -20], [8, -20], [8, -22], [7.4, -25.1], [5.7, -27.7], [3.1, -29.4], [0, -30], [-3.1, -29.4], [-5.7, -27.7], [-7.4, -25.1], [-8, -22], [-8, -20]],
    raised: [
      { paint: "iron", box: [0, -13, 52, 4] },
      { paint: "brass", disc: [0, 30, 4] },
    ],
  },
  opencode: {
    paint: "slate",
    at: [0, 0],
    outline: [[-36, -26], [-36, 26], [-10, 26], [-10, 16], [-25, 16], [-25, -16], [-10, -16], [-10, -21], [10, -21], [10, -16], [25, -16], [25, 16], [10, 16], [10, 26], [36, 26], [36, -26]],
    // The hanger runs down to the square, and holds it.
    hang: 0,
    raised: [
      { paint: "iron", box: [0, -21, 24, 9] },
      { paint: "window", box: [0, 0, 16, 16], from: -0.03 },
    ],
  },
  skate: {
    paint: "oxide",
    outline: [[-20, 28], [-2, 28], [0, 6], [22, 2], [32, -6], [32, -16], [-22, -16]],
    raised: [
      { paint: "bone", poly: [[-28, -22], [34, -22], [38, -27], [34, -31], [-28, -31]] },
      { paint: "iron", box: [-14, -19, 5, 8], out: 0.12 },
      { paint: "iron", box: [20, -19, 5, 8], out: 0.12 },
      { paint: "bone", box: [-10, 18, 16, 3] },
      { paint: "bone", box: [-9, 11, 16, 3] },
    ],
  },
  "agent-browser": {
    paint: "bone",
    outline: [[-36, -26], [-36, 22], [-32, 28], [-10, 28], [-6, 22], [36, 22], [36, -26]],
    raised: [
      { paint: "iron", box: [0, 13, 64, 6] },
      { paint: "oxide", poly: [[2, 4], [24, -8], [14, -11], [19, -21], [13, -23], [8, -13], [1, -19]] },
      { paint: "brass", disc: [-26, 13, 2.5], out: 0.12 },
    ],
  },
  "mnemonic-mcp": {
    paint: "oxide",
    outline: [[-4, 6], [-24, 24], [-38, 18], [-34, 0], [-6, -3], [-22, -28], [-12, -31], [0, -8], [12, -31], [22, -28], [6, -3], [34, 0], [38, 18], [24, 24], [4, 6]],
    holes: [
      { poly: [[-14, 6], [-26, 15], [-29, 8]] },
      { poly: [[14, 6], [26, 15], [29, 8]] },
    ],
    raised: [
      { paint: "brass", disc: [0, 1, 7] },
    ],
  },
  t3c: {
    paint: "slate",
    outline: [[-14, -31], [-14, 16], [-10, 20], [8, 20], [8, 34], [12, 34], [12, 20], [14, 16], [14, -31]],
    raised: [
      { paint: "window", box: [0, 10, 18, 10] },
      { paint: "brass", disc: [-6, -4, 3] },
      { paint: "brass", disc: [6, -4, 3] },
      { paint: "bone", disc: [-6, -14, 3] },
      { paint: "bone", disc: [6, -14, 3] },
      { paint: "iron", box: [0, -24, 16, 4] },
    ],
  },
  discli: {
    paint: "teal",
    outline: [[-36, 28], [12, 28], [12, 14], [36, 14], [36, -18], [28, -18], [28, -30], [14, -18], [-8, -18], [-8, -6], [-18, -6], [-28, -18], [-28, -6], [-36, -6]],
    raised: [
      { paint: "bone", box: [-14, 17, 30, 3.5] },
      { paint: "bone", box: [-18, 8, 22, 3.5] },
      { paint: "bone", box: [16, -2, 28, 3.5] },
      { paint: "bone", box: [12, -10, 20, 3.5] },
    ],
  },
  "seek-light": {
    paint: "bone",
    outline: [[-16, -16], [-16, 16], [10, 24], [34, 30], [34, -30], [10, -24]],
    raised: [
      { paint: "window", poly: [[14, -22], [34, -28], [34, 28], [14, 22]] },
      { paint: "iron", disc: [-16, 0, 6] },
      { paint: "iron", box: [-4, -25, 7, 16] },
    ],
  },

  // Evidence and publishing.
  "agent-svgtools": {
    paint: "slate",
    outline: [[0, -33], [-18, 2], [-10, 20], [-10, 30], [10, 30], [10, 20], [18, 2]],
    holes: [{ disc: [0, 1, 4] }],
    raised: [
      { paint: "iron", box: [0, -16, 3, 26] },
      { paint: "brass", box: [0, 24, 22, 5] },
      { paint: "bone", box: [-28, 24, 8, 8] },
      { paint: "bone", box: [28, 24, 8, 8] },
      { paint: "iron", box: [0, 24, 58, 3], out: 0.12 },
    ],
  },
  awscli: {
    paint: "bone",
    outline: [[-26, 14], [-19, -30], [19, -30], [26, 14]],
    raised: [
      { paint: "iron", poly: [[-29, 12], [29, 12], [29, 18], [-29, 18]] },
      { paint: "teal", box: [0, -2, 44, 4] },
      { paint: "teal", box: [0, -20, 38, 4] },
    ],
  },
  freeze: {
    paint: "bone",
    outline: [[4.6, 32.7], [-4.6, 32.7], [-4.5, 7.8], [-26, 20.3], [-30.6, 12.4], [-9, 0], [-30.6, -12.4], [-26, -20.3], [-4.5, -7.8], [-4.6, -32.7], [4.6, -32.7], [4.5, -7.8], [26, -20.3], [30.6, -12.4], [9, 0], [30.6, 12.4], [26, 20.3], [4.5, 7.8]],
    raised: [
      { paint: "teal", disc: [0, 0, 7] },
      { paint: "slate", disc: [0, 21, 3.5], sides: 7 },
      { paint: "slate", disc: [-18.2, 10.5, 3.5], sides: 7 },
      { paint: "slate", disc: [-18.2, -10.5, 3.5], sides: 7 },
      { paint: "slate", disc: [0, -21, 3.5], sides: 7 },
      { paint: "slate", disc: [18.2, -10.5, 3.5], sides: 7 },
      { paint: "slate", disc: [18.2, 10.5, 3.5], sides: 7 },
    ],
  },
  gifsicle: {
    paint: "oxide",
    outline: [[-18, -14], [-18, 14], [-17.2, 19.4], [-14.7, 24.3], [-11, 28.3], [-6.2, 30.9], [-0.8, 32], [4.7, 31.4], [9.7, 29.2], [13.8, 25.6], [10, 18], [8, 10], [18, 6], [18, -14], [5, -14], [5, -33], [-5, -33], [-5, -14]],
    raised: [
      { paint: "mustard", box: [-8, 2, 5, 24] },
      { paint: "mustard", box: [6, -4, 5, 14] },
    ],
  },
  glow: {
    paint: "window",
    outline: [[14.1, -8.9], [18.1, -4.5], [20.8, 0.8], [22, 6.7], [21.5, 12.6], [19.5, 18.2], [16, 23.1], [11.4, 26.8], [5.9, 29.2], [0, 30], [-5.9, 29.2], [-11.4, 26.8], [-16, 23.1], [-19.5, 18.2], [-21.5, 12.6], [-22, 6.7], [-20.8, 0.8], [-18.1, -4.5], [-14.1, -8.9], [-9, -16], [9, -16]],
    raised: [
      { paint: "iron", box: [0, -19, 20, 8] },
      { paint: "iron", box: [0, -26, 14, 8], out: 0.12 },
      { paint: "oxide", poly: [[-7, -10], [-9, 6], [-3, 0], [0, 8], [3, 0], [9, 6], [7, -10], [5, -10], [6, 0], [2, -5], [-2, -5], [-6, 0], [-5, -10]] },
    ],
  },
  imagemagick: {
    paint: "slate",
    outline: [[-38, -24], [-30, -30], [30, -30], [38, -24], [18, -18], [8, 14], [14, 32], [-4, 24], [-16, -18]],
    raised: [
      { paint: "mustard", poly: [[-17, -18], [19, -18], [17, -11], [-15, -11]] },
      { paint: "brass", poly: [[2, 8], [4, 3], [9, 3], [5, 0], [7, -5], [2, -2], [-3, -5], [-1, 0], [-5, 3], [0, 3]] },
    ],
  },
  vhs: {
    paint: "iron",
    outline: [[-38, -22], [-38, 22], [38, 22], [38, -22], [30, -22], [26, -27], [-26, -27], [-30, -22]],
    raised: [
      { paint: "bone", box: [0, 10, 56, 12] },
      { paint: "bone", disc: [-15, -8, 8] },
      { paint: "bone", disc: [15, -8, 8] },
      { paint: "iron", disc: [-15, -8, 3.5], out: 0.12 },
      { paint: "iron", disc: [15, -8, 3.5], out: 0.12 },
    ],
  },
  postplan: {
    paint: "bone",
    outline: [[-38, 4], [38, 30], [14, -30], [2, -10], [-10, -24], [-12, -6]],
    raised: [
      { paint: "teal", poly: [[2, -10], [38, 30], [-12, -6]] },
    ],
  },

  // Shell, data and infrastructure.
  dotenvx: {
    paint: "mustard",
    outline: [[-26, -32], [-26, 30], [10, 30], [26, 14], [26, -32]],
    holes: [{ poly: [[-2.5, -21], [2.5, -21], [2.5, -7.5], [4.5, -6], [5.7, -3.8], [6, -1.3], [5.2, 1], [3.5, 2.9], [1.2, 3.9], [-1.2, 3.9], [-3.5, 2.9], [-5.2, 1], [-6, -1.3], [-5.7, -3.8], [-4.5, -6], [-2.5, -7.5]] }],
    raised: [
      { paint: "bone", poly: [[10, 30], [26, 14], [10, 14]] },
      { paint: "iron", disc: [-15, 20, 4] },
    ],
  },
  envconsul: {
    paint: "teal",
    outline: [[-5, 33], [5, 33], [5, 24], [16, 24], [16, 18], [9, 18], [9, -18], [4, -22], [1.5, -36], [-1.5, -36], [-4, -22], [-9, -18], [-9, 18], [-16, 18], [-16, 24], [-5, 24]],
    raised: [
      { paint: "window", box: [0, 2, 11, 24] },
      { paint: "oxide", box: [0, -3, 11, 14], out: 0.12 },
      { paint: "iron", box: [0, 33, 20, 4] },
    ],
  },
  gum: {
    paint: "oxide",
    outline: [[16.1, -3.5], [19.2, 1.5], [20.8, 7.3], [20.8, 13.2], [19, 18.9], [15.8, 23.8], [11.3, 27.7], [5.9, 30.2], [0, 31], [-5.9, 30.2], [-11.3, 27.7], [-15.8, 23.8], [-19, 18.9], [-20.8, 13.2], [-20.8, 7.3], [-19.2, 1.5], [-16.1, -3.5], [-12, -10], [-18, -31], [18, -31], [12, -10]],
    raised: [
      { paint: "window", disc: [0, 11, 16] },
      { paint: "teal", disc: [-6, 7, 4], out: 0.12 },
      { paint: "mustard", disc: [4, 4, 4], out: 0.12 },
      { paint: "oxide", disc: [1, 14, 4], out: 0.12 },
      { paint: "iron", box: [0, -20, 9, 8] },
    ],
  },
  jq: {
    paint: "bone",
    at: [-5.5, 10],
    outline: [[12, 33], [0, 33], [-10, 26], [-10, 8], [-20, 0], [-10, -8], [-10, -26], [0, -33], [12, -33], [12, -24], [4, -24], [0, -20], [0, -4], [-6, 0], [0, 4], [0, 20], [4, 24], [12, 24]],
    raised: [
      { paint: "iron", box: [7, 9, 18, 3] },
      { paint: "iron", box: [7, -9, 18, 3] },
      { paint: "oxide", disc: [18, 9, 5.5], out: 0.12 },
      { paint: "oxide", disc: [18, -9, 5.5], out: 0.12 },
    ],
  },
  bao: {
    paint: "bone",
    outline: [[-34, -12], [-31.9, -7], [-30.6, 0], [-28, 6.5], [-24.2, 12.3], [-19.3, 17.2], [-13.5, 20.9], [-6.9, 23.2], [0, 24], [6.9, 23.2], [13.5, 20.9], [19.3, 17.2], [24.2, 12.3], [28, 6.5], [30.6, 0], [31.9, -7], [34, -12]],
    raised: [
      { paint: "mustard", poly: [[-36, -10], [36, -10], [32, -30], [-32, -30]] },
      { paint: "iron", box: [0, -21, 66, 3], out: 0.12 },
      { paint: "oxide", disc: [0, 14, 5] },
      { paint: "iron", poly: [[-3, 16], [-22, 4], [-20, 1], [-2, 12]], out: 0.12 },
      { paint: "iron", poly: [[3, 16], [22, 4], [20, 1], [2, 12]], out: 0.12 },
    ],
  },
  "otel-cli": {
    paint: "mustard",
    outline: [[-38, 30], [4, 30], [4, 12], [24, 12], [24, -6], [38, -6], [38, -28], [6, -28], [6, -10], [-14, -10], [-14, 8], [-38, 8]],
    raised: [
      { paint: "iron", box: [-18, 19, 32, 6] },
      { paint: "teal", box: [5, 1, 28, 6] },
      { paint: "oxide", box: [22, -17, 24, 6] },
    ],
  },
  ripgrep: {
    paint: "oxide",
    at: [10, -14],
    outline: [[16.6, -0.2], [18, 6.8], [17.2, 14], [14.4, 20.6], [9.8, 26.1], [3.7, 29.9], [-3.2, 31.8], [-10.4, 31.6], [-17.2, 29.2], [-23, 25], [-27.2, 19.2], [-29.6, 12.4], [-29.8, 5.2], [-27.9, -1.7], [-24.1, -7.8], [-18.6, -12.4], [-12, -15.2], [-4.8, -16], [2.2, -14.6], [0, -18], [24, -36], [32, -28], [16, -6]],
    holes: [{ disc: [-6, 8, 15] }],
    raised: [
      { paint: "bone", poly: [[-23, 7], [-15, 12], [-10, 6], [-5, 12], [0, 6], [5, 12], [11, 7], [11, 3], [-23, 3]] },
    ],
  },
  usql: {
    paint: "slate",
    outline: [[-24, -20], [-24, 20], [-22.8, 22.8], [-19.4, 25.3], [-14.1, 27.3], [-7.4, 28.6], [0, 29], [7.4, 28.6], [14.1, 27.3], [19.4, 25.3], [22.8, 22.8], [24, 20], [24, -20], [14, -26], [14, -36], [7, -36], [7, -27], [-7, -27], [-7, -36], [-14, -36], [-14, -26]],
    raised: [
      { paint: "bone", box: [0, 10, 46, 3.5] },
      { paint: "bone", box: [0, -4, 46, 3.5] },
      { paint: "brass", disc: [14, 3, 3] },
    ],
  },
  yq: {
    paint: "teal",
    outline: [[-31, 29], [-17, 34], [-6, 9], [6, 9], [17, 34], [31, 29], [11, -6], [8, -34], [-8, -34], [-11, -6]],
    raised: [
      { paint: "oxide", box: [0, 28, 46, 4] },
      { paint: "iron", box: [0, 28, 13, 9], out: 0.12 },
      { paint: "bone", box: [0, -24, 16, 3] },
    ],
  },
  zellij: {
    paint: "iron",
    outline: [[-34, -31], [-34, 31], [34, 31], [34, -31]],
    raised: [
      { paint: "teal", box: [-15, 8, 30, 38] },
      { paint: "mustard", box: [-15, -21, 30, 14] },
      { paint: "bone", box: [17, 19, 26, 16] },
      { paint: "oxide", box: [17, -10, 26, 34] },
    ],
  },

  // Workspace commands.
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
