const words = (name) =>
  new Set(
    (name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .split(' ')
      .filter((w) => w.length > 2),
  );

/** True when two names share at least one meaningful word ("Gandikota Hari Krishna" / "Hari Krishna Gandikota"). */
export function namesOverlap(a, b) {
  const left = words(a);
  return [...words(b)].some((w) => left.has(w));
}
