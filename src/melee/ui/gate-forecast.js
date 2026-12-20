import { ZONES } from '../engine/zones.js';
import { liveShots, planVerdict, zoneForecast } from './zone-forecast.js';

// A group of possible body parts is one shot. Do not put the total
// beside an individual target, or the volley will read as a single hit.
function tell(shot) {
  if (shot.ground) return '바닥';
  if (shot.red != null) return ZONES[shot.red].short + ' 관통';
  const options = ZONES.filter(z => shot.weights[z.id] > 0);
  if (options.length === 1) return options[0].short;
  if (options.length === 3 && options.every(z => z.id < 3)) return '위쪽 세 칸 중 한 곳';
  return options.length + '칸 중 한 곳';
}

export function gateForecast(battle, analysis) {
  const shots = liveShots(battle.intent, analysis);
  const cells = zoneForecast(battle.intent, analysis);
  const { hurt, safe, estimate } = planVerdict(battle, analysis, cells);
  const eased = cells.some(c => c.mitigated);
  const danger = cells.some(c => c.threatened && !c.answered);
  const line = shots.length + '발 · ' + shots.map(tell).join(' → ');
  const result = !hurt ? safe : (eased ? '관통 완화 · ' : '') + '전체 ' + estimate + ' 피해 ' + hurt;
  return { line, result, cells, danger };
}
