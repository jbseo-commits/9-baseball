// Pure model of each arena's falling weather: whether rain crosses the frame and whether lightning flashes the sky
// (with its late thunder). It follows the paintings: the gate is a lightning storm, the escarpment has painted rain,
// the foundry, graveyard and sanctuary sit under a clear moon and the Act 3 courtyard under an eclipse. Floor
// ripples, flame embers and drifting motes stay with ambient-model.js and stage-life-model.js.

export const STAGE_WEATHER = {
  gate: { rain: true, thunder: true },
  high: { rain: true, thunder: false },
  kiln: { rain: false, thunder: false },
  grave: { rain: false, thunder: false },
  ash: { rain: false, thunder: false },
  camp: { rain: false, thunder: false },
  cinder: { rain: false, thunder: false },
  ashroad: { rain: false, thunder: false },
  causeway: { rain: false, thunder: false },
  quarry: { rain: false, thunder: false },
  flats: { rain: false, thunder: false },
  ironmile: { rain: false, thunder: false },
};

export const weatherFor = (key) => STAGE_WEATHER[key] ?? STAGE_WEATHER.gate;
