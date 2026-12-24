// The two leads from Wyrwood to the head of the strip, in the container's
// axes. Each starts just inside its collar and hangs in one slack curve:
// through the open frame of the bench rack before the trunk, between the two
// racks at the deck's edge and through the rail there, under the lifting bar
// and down to its socket. It falls fast enough from the trunk to pass under the
// Skills cable, which rises from it as the levels part, and under the plates of
// the bench rack as that rack's own view sees them.
export const rootLeads = [
  [[-4.857, 6.543, -13.97], [-4.837, 6.48, -13.897], [-4.73, 5.96, -13.38], [-4.57, 5.12, -12.62], [-4.36, 4.78, -11.4], [-4.14, 4.6, -9.6], [-4.02, 4.46, -7.8], [-4.22, 4.27, -5.2], [-4.74, 4.07, -2.4], [-5.38, 4.1, 0.2], [-5.63, 3.98, 1.75]],
  [[-4.509, 6.659, -14.255], [-4.497, 6.591, -14.182], [-4.41, 6, -13.68], [-4.24, 5.1, -12.98], [-4, 4.78, -11.6], [-3.78, 4.6, -9.7], [-3.62, 4.46, -7.8], [-3.77, 4.27, -5.2], [-4.19, 4.07, -2.4], [-4.72, 4.1, 0.2], [-4.95, 3.98, 1.75]],
];
// Where each comes out of the trunk's bark, and which way it runs there. A
// collar stands on the bark at that place.
export const rootCollars = [
  { at: [-4.837, 6.48, -13.897], along: [0.151, -0.695, 0.703] },
  { at: [-4.497, 6.591, -14.182], along: [0.112, -0.749, 0.653] },
];
// Where the tree's stretch of a lead meets the container's. The lifting bar
// stands in front of this place in every view of the container that shows the
// leads over it, as it does where the painted bar meets the drawn slings. So a
// painted lead goes up behind the bar, and one held by a tree in line drawing
// comes out over it in line drawing too.
export const rootJoin = -6.05;
