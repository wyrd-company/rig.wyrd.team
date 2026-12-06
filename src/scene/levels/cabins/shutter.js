import { MathUtils } from "three";

// Metres per unit of cabin opening. A point (y,z) rotates about the panel's X axis,
// so its velocity is the carriage velocity plus the derivative of that rotation.
// Speed is convex in (y,z): the 12 corners of the painted section's convex hull
// cover all seven meshes. At intervals of 0.000001 the four moving phases peak
// at 79.012, 49.753, 89.142 and 9.025. Between samples speed can increase by
// at most 0.008: |smoothstep'| <= 1.5/d, |smoothstep''| <= 6/d², the shortest
// phase d is 0.055 and the maximum point radius is 0.784 m. Differentiating
// the translation and rotation below gives acceleration < 16,000 m/cabin².
export const shutterSpeedBounds = [
  { from: 0, to: 0.4, maxSpeed: 0 },
  { from: 0.4, to: 0.465, maxSpeed: 80 },
  { from: 0.465, to: 0.545, maxSpeed: 50 },
  { from: 0.545, to: 0.6, maxSpeed: 90 },
  { from: 0.6, to: 0.63, maxSpeed: 10 },
  { from: 0.63, to: 1, maxSpeed: 0 },
];

export function installShutter(ctx, template) {
  const panel = template.clone();
  const { home, ex } = template.userData;
  ctx.frame.add(panel);
  ctx.joint("front", panel);
  ctx.onPose(({ cabin }) => {
    const ease = MathUtils.smoothstep;
    const raised = ease(cabin, 0.4, 0.465) - ease(cabin, 0.545, 0.6);
    const tilt = Math.PI * 0.5 * raised;
    const across = ease(cabin, 0.465, 0.545);
    // Tip outward, travel flat under the rising bonnet, then lower into the rear guides.
    panel.position.copy(home).addScaledVector(ex, ease(cabin, 0.4, 0.63));
    panel.rotation.x = -tilt;
    panel.position.y += 2.25 * raised;
    panel.position.z += 0.8 * Math.sin(tilt) * (1 - 2 * across);
  });
}
