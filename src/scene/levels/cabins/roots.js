// The two leads from Wyrwood to the head of the strip, in the container's
// axes. Each starts just inside its collar and hangs in one slack curve:
// through the open frame of the bench rack before the trunk, between the two
// racks at the deck's edge and through the rail there, under the lifting bar
// and down to its socket.
export const rootLeads = [
  [[-4.858, 6.516, -13.988], [-4.55, 5.99, -12.6], [-4.16, 5.19, -10], [-4.04, 4.68, -7.8], [-4.22, 4.27, -5.2], [-4.74, 4.07, -2.4], [-5.38, 4.10, 0.2], [-5.63, 3.98, 1.75]],
  [[-4.517, 6.627, -14.273], [-4.16, 5.99, -12.6], [-3.75, 5.19, -10], [-3.62, 4.68, -7.8], [-3.77, 4.27, -5.2], [-4.19, 4.07, -2.4], [-4.72, 4.10, 0.2], [-4.95, 3.98, 1.75]],
];
// Where each comes out of the trunk's bark, and which way it runs there. A
// collar stands on the bark at that place.
export const rootCollars = [
  { at: [-4.837, 6.48, -13.897], along: [0.213, -0.355, 0.910] },
  { at: [-4.497, 6.591, -14.182], along: [0.203, -0.357, 0.912] },
];
// Where the tree's stretch of a lead meets the container's. The lifting bar
// stands in front of this place in every view of the container that shows the
// leads over it, as it does where the painted bar meets the drawn slings. So a
// painted lead goes up behind the bar, and one held by a tree in line drawing
// comes out over it in line drawing too.
export const rootJoin = -6.05;
