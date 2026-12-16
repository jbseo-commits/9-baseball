import React, { useState } from 'react';
import { DECK_LIMIT, equippedTechnique } from '../campaign/deck-run.js';
import { usesCardDraft } from '../campaign/expedition-draft.js';
import { TECH_STAGES, treeCardGrant } from '../campaign/tech-trees.js';
import { CARD_DEFS, deckEntryDef } from '../engine/content.js';
import { ChoiceArt, ChoiceCard } from './DeckChoice.jsx';

const COMPLETION = ['관문 승리', '첫 순찰대 격파', '1막 보스 격파', '2막 엘리트 격파', '2막 보스 격파'];
const MASTERY_OUTCOMES = {
  breach: '최대 두 거리 접근', tempo: '두 턴 기력 상승', crush: '강타 · 후속 연사 차단',
  guard: '회복 · 첫 피격 보호', retreat: '한 거리 후퇴 · 계열 카드 준비', rip: '후속 연사 차단 · 기력 상승',
};

function BranchOutcome({ node }) {
  return <span className="tech-branch-outcome"><b>{node.title}</b><small>{MASTERY_OUTCOMES[node.effects.capstone.mode]}</small></span>;
}

export function TreeDestinations({ tree }) {
  return <ul className="tech-destinations" aria-label="갈래별 완성기">
    {tree.nodes.filter((node) => node.stage === 5).map((node) => <li key={node.id}><BranchOutcome node={node} /></li>)}
  </ul>;
}

export function NextGrowth({ run }) {
  const next = run.tree.length;
  if (next >= COMPLETION.length || run.failed || run.finished) return null;
  return <p className="tech-next-growth">다음 성장 {TECH_STAGES[next]} · {COMPLETION[next]} 후</p>;
}

export function TreeBranches({ tree, learned = [], offers = [], draft = false }) {
  const activeLane = tree.nodes.find((node) => node.id === learned[0])?.lane;
  return <div className="tech-tree-branches">
    {['left', 'right'].map((lane) => {
      const nodes = tree.nodes.filter((node) => node.lane === lane);
      return <div className="tech-tree-lane" key={lane} data-closed={Boolean(activeLane && activeLane !== lane)}>
        <h3>{nodes[0].title}{activeLane && <small>{lane === activeLane ? '선택한 계열' : '이번 원정에서는 잠김'}</small>}</h3>
        <ol>
          {TECH_STAGES.map((name, index) => <li key={name}>
            <span className="tech-tree-stage">{name}</span>
            <ul>{nodes.filter((node) => node.stage === index + 1).map((node) => {
              const status = learned.includes(node.id) ? 'learned' : offers.some((offer) => offer.id === node.id) ? 'offered' : '';
              return <li key={node.id} data-status={status}><b>{node.title}{status === 'learned' && <small>습득</small>}</b><p>{draft ? node.draftDetail ?? node.detail : node.detail}</p>
                {node.stage === 5 && <a className="deck-riposte-review" href={`?technique=${tree.technique}&branch=${lane}`} target="_blank" rel="noopener">완성기 연습 ↗</a>}
              </li>;
            })}</ul>
          </li>)}
        </ol>
      </div>;
    })}
  </div>;
}

export function TechProgress({ tree, run, offers, onChoose }) {
  const draft = usesCardDraft(run);
  const [selected, select] = useState(() => offers.length === 1 ? offers[0].id : null);
  const [replace, setReplace] = useState(null);
  const node = offers.find((offer) => offer.id === selected);
  const grant = node && treeCardGrant(run, node);
  const destination = node?.stage === 1 && tree.nodes.find((end) => end.stage === 5 && end.lane === node.lane);
  const capstone = tree.nodes.find((entry) => entry.stage === 5 && run.tree.includes(entry.id));
  const next = run.tree.length;
  const chosen = tree.nodes.find((entry) => entry.id === run.tree[0]);

  return <section className="deck-run-rewards tech-tree" aria-labelledby="run-tree-heading">
    <header>
      <div><p className="campaign-kicker">{tree.name} · {next} / 5</p>
        <h2 id="run-tree-heading">{offers.length ? TECH_STAGES[offers[0].stage - 1] : '성장 트리'}</h2></div>
      <ol className="tech-milestones" aria-label="성장 단계">
        {TECH_STAGES.map((stage, i) => <li key={stage} aria-current={i === next ? 'step' : undefined}
          data-done={i < next} aria-label={stage + (i < next ? ' 완료' : '')} title={stage} />)}
      </ol>
      {(chosen || capstone) && <span>{capstone ? `완성기 · ${capstone.title}` : chosen.title}</span>}
    </header>
    {!offers.length && <NextGrowth run={run} />}
    {offers.length > 0 && next === 0 && <p className="reward-howto" role="note">확정하면 다른 계열은 잠깁니다.</p>}
    {offers.length > 0 && <div className="deck-choice-split">
      <div className="deck-choice-line deck-growth-list" data-layout={offers.length === 1 ? 'single' : 'pair'} role="group" aria-label="성장 선택지">
        {offers.map((entry) => {
          const ground = !entry.card ? entry.effects.variant === 'guard' ? 'sleeveSeal' : 'foldedRow' : undefined;
          const reward = treeCardGrant(run, entry);
          const effect = draft ? entry.draftDetail ?? entry.detail : entry.detail;
          const ending = entry.stage === 1 && tree.nodes.find((end) => end.stage === 5 && end.lane === entry.lane);
          return <ChoiceCard key={entry.id} title={entry.title} selected={selected === entry.id}
            onSelect={() => { if (selected !== entry.id) { select(entry.id); setReplace(null); } }}
            art={<ChoiceArt fighter={run.fighter} kind={entry.card ?? tree.technique} ground={ground} masteryMode={entry.effects.capstone?.mode} />}
            description={effect}
            tags={[reward && !effect.includes(CARD_DEFS[reward].name) && { text: `카드 · ${CARD_DEFS[reward].name}`, tone: 'new' },
              reward && run.deck.length >= DECK_LIMIT && { text: '교체 필요', tone: 'pivot' },
              entry.effects.capstone && { text: MASTERY_OUTCOMES[entry.effects.capstone.mode], tone: 'build' }].filter(Boolean)}>
            {ending && <small className="tech-branch-goal">완성기 <b>{ending.title}</b> · {MASTERY_OUTCOMES[ending.effects.capstone.mode]}</small>}
          </ChoiceCard>;
        })}
      </div>
      {node && <section className="deck-choice-panel" aria-label={`${node.title} 상세`}>
        <div className="deck-choice-detail" key={node.id} aria-live="polite">
          <p className="deck-card-delta">{node.title} 선택{grant && run.deck.length < DECK_LIMIT && ` · 덱 ${run.deck.length} → ${run.deck.length + 1}장`}{destination ? ` · 다른 계열 잠김 · 완성기 ${destination.title}` : ''}</p>
        </div>
        {replace !== null ? <div className="deck-choice-commit">
          <label>{CARD_DEFS[grant].name}와 교체할 카드
            <select aria-label="성장 카드와 교체할 카드" value={replace} onChange={(event) => setReplace(event.target.value)}>
              <option value="">선택</option>
              {run.deck.map((entry, index) => <option key={index} value={index}>
                {deckEntryDef(entry).name}{index === equippedTechnique(run)?.index ? ' · 장착' : ''}
              </option>)}
            </select>
          </label>
          <button type="button" className="deck-run-primary" disabled={replace === ''} onClick={() => onChoose(node.id, Number(replace))}>교체 확정</button>
          <button type="button" onClick={() => setReplace(null)}>취소</button>
        </div> : <div className="deck-choice-commit"><button type="button" className="deck-run-primary" onClick={() => {
          if (grant && run.deck.length >= DECK_LIMIT) setReplace('');
          else onChoose(node.id);
        }}>성장 확정</button></div>}
      </section>}
    </div>}
    <details><summary>전체 성장 경로</summary><TreeBranches tree={tree} learned={run.tree} offers={offers} draft={draft} /></details>
  </section>;
}
