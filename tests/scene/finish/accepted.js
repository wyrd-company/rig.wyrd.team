// The workspace container and Xolotl were accepted by the operator before the
// finish rules were written, and they are the standard the rest is held to.
// Nobody touches them. Measured by the letter of the rules, these of their
// parts miss a limit, by the figure here. The table prints them as `accepted`
// and calls them short as soon as they get worse.
//
// Only a part the operator has accepted goes in this list, and no figure is
// raised without them. Each is as it was measured, and not rounded up.
//
// bare: the share of the picture. step: how far a curve is off, in pixels.
// flat: the same for a round shape shaded flat with no `userData.flats`.
export const accepted = {
  // The plate runs on round its lettering, the keypad and the sockets.
  "group-connection-strip": { bare: { desk: 0.180605, phone: 0.165624 } },
  // The board runs on round its words.
  "toha-template": { bare: { desk: 0.10373 } },
  // The long lines of the muzzle and the brow. Its plates are angular on purpose.
  xolotl: { step: { desk: 1.9582, phone: 1.0992 }, flat: { desk: 11.1596, phone: 8.8694 } },
  // A lantern, with six sides on purpose.
  "skills-unit": { step: { desk: 2.4931, phone: 2.3778 } },
  // The rounded ends of the tank on each card.
  "homebrew-feature": { step: { desk: 1.2606, phone: 1.0767 } },
  "node-feature": { step: { desk: 1.2591, phone: 1.0756 } },
  // Where a lead or a root bends.
  "wyrwood-roots": { step: { desk: 1.1391 } },
  "t3-code": { step: { desk: 0.9578, phone: 0.6925 } },
  "group-automation": { step: { desk: 0.7228, phone: 0.6099 } },
  "nats-unit": { step: { desk: 0.5159 } },
  // A corner of the mark on its card, laid on flat.
  "claude-code-cli": { flat: { desk: 0.7322 } },
  // The gear, which is cut from a sheet. It has 105 sides to the circle.
  dagu: { flat: { desk: 0.0108, phone: 0.0091 } },
};
