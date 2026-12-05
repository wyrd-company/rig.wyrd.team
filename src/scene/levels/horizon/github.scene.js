export default function install({ include, place }) {
  include((p) => p.slug === "horizon-github");
  place("horizon-github", ({ frame }) => frame.position.set(-72, 70, 354));
}
