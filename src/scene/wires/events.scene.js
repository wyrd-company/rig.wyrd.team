export default function install({ defineRoute }) {
  defineRoute("events", {
    cables: [
      [
        { at: "horizon-github", fitting: "line" },
        { at: "trowel-pod", fitting: "in" },
        { at: "nats", fitting: "out" },
        { at: "leg-02-worker", fitting: "hip" },
        { through: [10.6, 20.6, -7.8] },
        { at: "nats-trunk", fitting: "in" },
        { through: [-0.8, 20.5, -9.1] },
        { through: [-1.3, 26.4, -6.8] },
        { at: "trowel-dish", fitting: "in" },
        { through: [-1.3, 26.2, -6.3] },
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [
      [0, 0],
      [0, 1],
      [0, 5],
      [0, 8],
      [0, 10],
    ],
    cabin: 4,
  });
}
