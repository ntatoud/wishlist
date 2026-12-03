/**
 * What a save sends to go from `before` to `wanted`: the ids to add, then the
 * ids to take out, each in the order given.
 */
export const membershipChanges = (
  before: readonly string[],
  wanted: readonly string[]
) => {
  const was = new Set(before);
  const want = new Set(wanted);

  return {
    added: wanted.filter((id) => !was.has(id)),
    removed: before.filter((id) => !want.has(id)),
  };
};
