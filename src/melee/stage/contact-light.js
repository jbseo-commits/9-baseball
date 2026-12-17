// Scene colours affect only the painted body and floor. Ward markers, damage,
// the flash mask and the character's palette textures stay independent.
export const shadows = {
  gate: 0x0b1324, kiln: 0x251223, high: 0x251329,
  cinder: 0x1d0d15, ashroad: 0x170f1e, causeway: 0x080c2a,
  quarry: 0x081b20, flats: 0x091429, ironmile: 0x221120,
  grave: 0x0a1822, ash: 0x1c0a16, camp: 0x1a101e,
};

// Colours behind the player and enemy in the planning view. The new paintings already
// have directional light, so a second pair of moving shafts would cut across their skyline.
export const roadLights = {
  cinder: { left: 0xff995e, right: 0xffb375 },
  ashroad: { left: 0xff8070, right: 0xc3bae8 },
  causeway: { left: 0x89adff, right: 0xffcd85 },
  quarry: { left: 0xb7e4ff, right: 0x71ffe1 },
  flats: { left: 0xffc689, right: 0x97d7ff },
  ironmile: { left: 0xff9950, right: 0xffcd76 },
};

export function contactShade(bottom = 144) {
  const lift = Math.max(0, 144 - bottom);
  const air = Math.min(1, lift / 24);
  return { spread: 1 + air * .18, soft: .47 - air * .24, core: .68 * Math.max(0, 1 - lift / 10) };
}

// On the cut frame the body has already crossed the enemy. Reserve the
// forward half of its cel, even while the camera is still on the wind-up.
export function cutLanding(wanted, reach, width) {
  return Math.min(wanted, width - reach - 12);
}

export function cutFocus(x, landing, reach, width, z) {
  return Math.max(x, landing + reach + 10 - width / (2 * z));
}

// Constrain a contact close-up to the visible figures, not the full transparent
// sprite carrier. This affects neither the planning transform nor hit testing.
export function frameContact(view, sn, bounds, width, height) {
  const { left, right, top, bottom } = bounds;
  const z = Math.min(view.z, width / (right - left), height / (bottom - top));
  const hw = width / (2 * z), hh = height / (2 * z);
  // Ease in the framing correction on the leading edge and release it with
  // the snap. Once the zoom peaks, feet and the high shoulder fit together.
  const fit = (v, min, max) => v + (Math.min(max, Math.max(v, min)) - v) * sn;
  return { z, x: fit(view.x, right - hw, left + hw), y: fit(view.y, bottom - hh, top + hh) };
}
