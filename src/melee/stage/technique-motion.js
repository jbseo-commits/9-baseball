export const doctrinePose = (kind, index) => `hero-technique-${kind}-${index}`;

export const masteryPose = (kind, index) => `hero-mastery-${kind}-${index}`;

/** A technique's dense 8-frame stage playback (see STRIPS_8F). */
export const stripPose = (kind, index) => `hero-strip-${kind}-${index}`;

export const DOCTRINE_MOTION = {
  ironPoint: { frames: [[0, 0], [1, 0.09], [2, 0.18], [3, 0.24], [2, 0.33], [1, 0.41]], strike: 0.24, lunge: 27, duration: 0.56 },
  scarfBreak: { frames: [[0, 0], [1, 0.10], [2, 0.20], [3, 0.33]], strike: 0.20, duration: 0.44 },
  emberHew: { frames: [[0, 0], [1, 0.11], [2, 0.32], [3, 0.46], [0, 0.58]], strike: 0.32, lunge: 24, duration: 0.66 },
  haftBrace: { frames: [[0, 0], [1, 0.10], [2, 0.19], [3, 0.30], [1, 0.41]], strike: 0.19, duration: 0.53 },
  shieldHold: { frames: [[0, 0], [1, 0.11], [2, 0.22], [3, 0.40]], strike: 0.22, fx: 'shieldPlant', duration: 0.53 },
  hookReap: { frames: [[0, 0], [1, 0.13], [2, 0.24], [3, 0.39]], strike: 0.24, lunge: 10, duration: 0.54 },
  hookBind: { frames: [[0, 0], [1, 0.13], [2, 0.245], [3, 0.35]], strike: 0.245, duration: 0.50 },
};
