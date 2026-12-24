const covers = new Set<string>();

/** Lets scenes that cover the whole screen pause the grain falling behind them. */
export const backdrop = {
  get hidden() {
    return covers.size > 0;
  },
  /** Each scene speaks for itself, so one leaving the screen cannot undo another. */
  cover(scene: string, covering: boolean) {
    if (covering) covers.add(scene);
    else covers.delete(scene);
  },
};
