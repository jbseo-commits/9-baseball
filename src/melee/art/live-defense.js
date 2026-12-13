import { wardPose } from './wards.js';

// Keep one actor from the first idle frame through the counter. The rear,
// overhead and thrust wards are different drawings on the same native sheet.
export function withSwordDefense(art) {
  // Tip positions on guard_high/mid/low frame 2, the last preparation drawing.
  const tips = [[132, 50], [119, 82], [122, 136]];
  const contactMarks = {};
  const liveDefense = art.wards.map(({ contact }, zone) => {
    const level = ['high', 'mid', 'low'][Math.floor(zone / 3)];
    const prepare = 'hero-guard-' + level;
    contactMarks[prepare] = tips[Math.floor(zone / 3)];
    contactMarks[wardPose(zone)] = contact;
    return { prepare, contact: wardPose(zone), recover: 'hero-parry-' + level };
  });
  return { ...art, liveDefense, contactMarks };
}
