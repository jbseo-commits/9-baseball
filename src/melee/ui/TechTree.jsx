import React, { useState } from 'react';
import { DECK_LIMIT, equippedTechnique } from '../campaign/deck-run.js';
import { usesCardDraft } from '../campaign/expedition-draft.js';
import { TECH_STAGES, treeCardGrant } from '../campaign/tech-trees.js';
import { CARD_DEFS, deckEntryDef } from '../engine/content.js';
import DoctrineCel from './DoctrineCel.jsx';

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
  const [selected, select] = useState(null);
  const replacement = offers.find((node) => node.id === selected);
  const nextCard = replacement && CARD_DEFS[treeCardGrant(run, replacement)];
  const capstone = tree.nodes.find((node) => node.stage === 5 && run.tree.includes(node.id));
  const next = run.tree.length;
  const chosen = tree.nodes.find((node) => node.id === run.tree[0]);
  return <section className="deck-run-rewards tech-tree" aria-labelledby="run-tree-heading">
    <header>
      <div><p className="campaign-kicker">{tree.name} · {run.tree.length} / 5</p>
        <h2 id="run-tree-heading">{offers.length ? TECH_STAGES[offers[0].stage - 1] : '성장 트리'}</h2></div>
      {(chosen || capstone) && <span>{capstone ? `완성기 · ${capstone.title}` : chosen.title}</span>}
    </header>
    {!offers.length && next < COMPLETION.length && !run.failed && !run.finished && <p className="tech-next-growth">
      다음 성장 {TECH_STAGES[next]} · {COMPLETION[next]} 후
    </p>}
    {offers.length > 0 && <div className="deck-reward-choices" role="group" aria-label="성장 선택지">
      {offers.map((node) => {
        const mastery = node.stage === 5;
        const destination = node.stage === 1 && tree.nodes.find((end) => end.stage === 5 && end.lane === node.lane);
        return <button type="button" key={node.id} className="deck-reward-card" aria-pressed={selected === node.id} onClick={() => {
          if (treeCardGrant(run, node) && run.deck.length >= DECK_LIMIT) select(node.id);
          else onChoose(node.id);
        }}>
          {mastery && <DoctrineCel fighter={run.fighter} kind={tree.technique} mastery className="deck-reward-cel" />}
          <strong>{node.title}</strong><span>{draft ? node.draftDetail ?? node.detail : node.detail}</span>
          {destination && <BranchOutcome node={destination} />}
        </button>;
      })}
    </div>}
    {nextCard && <div className="tech-tree-replace">
      <p>{nextCard.name}와 교체할 덱의 카드 한 장을 고르세요.</p>
      <div className="deck-reward-choices">
        {run.deck.map((entry, index) => <button key={index} type="button" onClick={() => onChoose(selected, index)}>
          {deckEntryDef(entry).name}{index === equippedTechnique(run)?.index ? ' · 장착' : ''}
        </button>)}
      </div>
      <button type="button" onClick={() => select(null)}>취소</button>
    </div>}
    <details><summary>전체 성장 경로</summary><TreeBranches tree={tree} learned={run.tree} offers={offers} draft={draft} /></details>
  </section>;
}
