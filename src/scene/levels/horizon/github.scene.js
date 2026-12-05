export default function install({ include, placePart }) {
  include((p) => p.slug === "horizon-github");
  placePart("horizon-github", ({ frame }) => frame.position.set(-72, 70, 354));
}
