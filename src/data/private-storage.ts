type Storage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  multiRemove: (keys: string[]) => Promise<void>;
};
// A late network response or queued draft save must not restore data after logout.
export function createPrivateStorage(storage: Storage) {
  const scopes = new Map<
    string,
    { active: boolean; epoch: number; queue: Promise<unknown> }
  >();
  const scope = (owner: string) => {
    if (!scopes.has(owner))
      scopes.set(owner, { active: false, epoch: 0, queue: Promise.resolve() });
    return scopes.get(owner)!;
  };
  return {
    activate(owner: string) {
      scope(owner).active = true;
    },
    async read(owner: string, kind: "cache" | "draft") {
      const s = scope(owner);
      await s.queue.catch(() => {});
      return s.active ? storage.getItem(`lockin.${kind}.${owner}`) : null;
    },
    write(owner: string, kind: "cache" | "draft", value: string) {
      const s = scope(owner),
        epoch = s.epoch;
      const next = s.queue
        .catch(() => {})
        .then(() =>
          s.active && s.epoch === epoch
            ? storage.setItem(`lockin.${kind}.${owner}`, value)
            : undefined,
        );
      s.queue = next;
      return next;
    },
    clear(owner: string) {
      const s = scope(owner);
      s.active = false;
      s.epoch++;
      const next = s.queue
        .catch(() => {})
        .then(() =>
          storage.multiRemove([
            `lockin.cache.${owner}`,
            `lockin.draft.${owner}`,
          ]),
        );
      s.queue = next;
      return next;
    },
  };
}
