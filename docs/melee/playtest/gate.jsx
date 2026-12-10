import React from 'react';
import { createRoot } from 'react-dom/client';
import { createRun, runBattleMods } from '../../../src/melee/campaign/deck-run.js';
import { expeditionBattles } from '../../../src/melee/campaign/expedition.js';
import App from '../../../src/melee/ui/App.jsx';
import { LoadBoundary } from '../../../src/melee/ui/LoadRecovery.jsx';
import '../../../src/melee/ui/melee.css';
import '../../../src/melee/ui/campaign.css';

// The expedition's first stop is the gate archer. Use the ordinary no-meta run and its own derived battle seed.
// This single fight lives in memory so a supervised session never reads, creates or overwrites any expedition save.
const run = createRun('sera', 43, null, 'ossuary-wall');
const [gate] = expeditionBattles(run.seed, run);
const root = createRoot(document.getElementById('melee-root'));
function finish() {
  root.render(<main style={{ padding: '2rem', color: '#eee2ca', fontFamily: 'system-ui' }}>
    <h1>첫 관문 종료</h1><p>이 탭을 닫고 질문을 작성하던 검수 탭으로 돌아가세요.</p>
    <button type="button" style={{ minHeight: 44 }} onClick={() => window.close()}>검수로 돌아가기</button>
  </main>);
}
root.render(<LoadBoundary><App fighter={run.fighter} playerHp={run.hp} expeditionDeck={run.deck}
  seedInput={gate.seed} startDistance={gate.distance} runMods={runBattleMods(run, gate)} retry={false}
  onRoute={finish} onExit={finish} exitLabel="검수로 돌아가기" resultRouteLabel="검수로 돌아가기" /></LoadBoundary>);
