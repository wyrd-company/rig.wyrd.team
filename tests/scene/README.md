## Cable and span clearance

Run `node --test tests/scene/clearance.test.mjs` to check the currently registered levels. The normal scene contract suite also runs this test. Its diagnostic lists the levels, registered parts, drawable wires and fitted spans. A failure identifies the cable and segment (both counted from one), or the span joint, the obstructing part and each failing pair of cabin opening and level separation values.

The test follows the cable centreline and each span axis through the visible bodies at every cabin step, with the levels together, halfway apart and fully apart. A world-space box filters candidate meshes. Double-sided triangle intersections then determine the occupied lengths, including segments entirely inside a closed mesh. Each span skips its own painted segment.

A fitted end can sit inside the casting that contains its socket. Only the entering or leaving segment gets that allowance, and only through the occupied interval of a mesh containing the physical socket after resolving fitting aliases. A second casting on the same part, even if it overlaps the first, a neighbouring part such as Vector, and a bend offset from a fitting all count as obstructions. Touches within 0.00001 metres are treated as numerical contact. Fixtures exercise an embedded socket, an overlapping neighbour and an enclosed offset segment.
