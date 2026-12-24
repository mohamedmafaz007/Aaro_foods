/**
 * The camera that photographed the table in the opening scene. Knowing it lets the packs,
 * their shadows and the falling grain stand in the picture at the right size and place.
 *
 * Lengths are metres. X runs right from the middle of the round board, Y runs away from
 * the viewer, Z up from the table. In the picture, lengths are fractions of its width.
 */
export const TABLE = {
  /** Width of the picture against its height. */
  aspect: 2400 / 1656,
  lens: 50 / 36,
  /** Height of the camera, and its distance from the middle of the board. */
  eye: 0.225,
  back: 1.55,
  /** Where the middle of the board and the horizon are. */
  centre: 0.705,
  horizon: 0.387,
  board: { height: 0.022, radius: 0.2685 },
  /** The near edge of the table. */
  edge: -0.472,
  pack: { height: 0.21, ring: 0.17 },
};

const front = TABLE.back - TABLE.pack.ring;

/** Width of the whole picture for each pixel of the front pack's height. */
export const PICTURE_PER_PACK = front / (TABLE.lens * TABLE.pack.height);

/**
 * Where a pack stands, measured in heights of the front pack from the front pack's foot.
 * `turn` is its place on the ring in radians, 0 being nearest; `lift` is metres in the air.
 */
export function packPlace(turn: number, lift = 0, camera = 0) {
  const x = TABLE.pack.ring * Math.sin(turn);
  const y = -TABLE.pack.ring * Math.cos(turn);
  const distance = TABLE.back + y;
  const above = TABLE.eye - TABLE.board.height;
  const unit = PICTURE_PER_PACK * TABLE.lens;
  return {
    x,
    y,
    scale: front / distance,
    right: (unit * (x + camera)) / distance,
    down: unit * ((above - lift) / distance - above / front),
  };
}
