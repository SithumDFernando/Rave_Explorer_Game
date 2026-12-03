// Build connected sectors before releasing old ones. The streaming policy
// supplies prefetch margins and hysteresis at turns and doorways.
export function createSectorStream(root, factories) {
  const mounted = new Map();
  return {
    has(id) { return mounted.has(id); },
    sync(required) {
      for (const id of required) {
        if (mounted.has(id)) continue;
        const sector = factories[id]();
        mounted.set(id, sector);
        root.add(sector.group);
      }
      for (const [id, sector] of mounted) {
        if (required.includes(id)) continue;
        sector.dispose();
        mounted.delete(id);
      }
    },
    dispose() {
      this.sync([]);
    },
  };
}
