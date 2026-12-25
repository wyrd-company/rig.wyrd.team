// The workspace container and Xolotl were accepted by the operator before the
// finish rules were written, and they are the standard the rest is held to.
// Nobody touches them. Measured by the letter of the rules, these of their
// parts miss a limit, by the figure here. The table prints them as `accepted`
// and calls them short only when they get worse.
//
// Only a part the operator has accepted goes in this list, and no figure is
// raised without them.
//
// bare: the share of the picture. step: pixels.
export const accepted = {
  // The plate runs on round its lettering, the keypad and the sockets.
  "group-connection-strip": { bare: { desk: 0.181, phone: 0.165624 } },
  // The board runs on round its words.
  "toha-template": { bare: { desk: 0.104 } },
  // The long lines of the muzzle and the brow.
  xolotl: { step: { desk: 1.96, phone: 1.1 } },
  // A lantern, with six sides on purpose.
  "skills-unit": { step: { desk: 2.49, phone: 2.38 } },
  // The rounded ends of the tank on each card.
  "homebrew-feature": { step: { desk: 1.26, phone: 1.08 } },
  "node-feature": { step: { desk: 1.26, phone: 1.08 } },
  // Where a lead or a root bends.
  "wyrwood-roots": { step: { desk: 1.14 } },
  "t3-code": { step: { desk: 0.96, phone: 0.69 } },
  "group-automation": { step: { desk: 0.72, phone: 0.61 } },
  "nats-unit": { step: { desk: 0.52 } },
};
