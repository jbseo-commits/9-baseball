import React, { useState } from 'react';
import { alphaCheck, alphaData, alphaReport, checks, recordAlpha, setAlpha } from '../alpha.js';
import './alpha-panel.css';

function saveReport() {
  const report = alphaReport(alphaData());
  if (!report) return;
  const blob = new Blob([JSON.stringify(report,null,2)], { type:'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'melee-alpha.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const value = b => b == null ? '관찰 중' : b ? '복귀' : '미복귀';
export default function AlphaPanel({ ego }) {
  const [row, read] = useState(alphaData);
  const [error, setError] = useState(false);
  const [experience, setExperience] = useState('new');
  const [source, setSource] = useState('invited');
  function refresh(ok) { setError(!ok); read(alphaData()); }
  function join() {
    const ok = setAlpha(true, experience, source);
    if (ok) recordAlpha(ego,'exposure');
    refresh(ok);
  }
  const id = ego ? 'ego' : 'deck';
  const m = alphaReport(row)?.[id];
  return <details className="alpha-panel" onToggle={() => read(alphaData())}>
    <summary>모바일 알파 검수 · {ego ? '에고' : '덱빌딩'}</summary>
    <p>동의하면 이 브라우저에만 두 모드의 진행 횟수, 첫 두 선택까지 걸린 시간, 복귀일과 공유 결과를 기록합니다. 자동 전송은 없습니다.</p>
    {error && <p role="alert">기기 저장소에 접근할 수 없습니다.</p>}
    {!m ? <>
      <label>덱빌딩 경험 <select value={experience} onChange={e => setExperience(e.target.value)}>
        <option value="new">처음</option><option value="experienced">경험 있음</option></select></label>
      <label>시작 경로 <select value={source} onChange={e => setSource(e.target.value)}>
        <option value="invited">테스트 초대</option><option value="link">공유 링크</option><option value="organic">직접 찾음</option></select></label>
      <button type="button" onClick={join}>동의하고 기기에 기록</button>
    </> : <>
      <p>모드 노출 {m.exposure || 0}회 · 새 원정 {m.run || 0}회 · 이어하기 {m.continue || 0}회</p>
      <p>두 번째 선택 {m.seconds == null ? '대기 중' : m.seconds + '초'} · 첫날 원정 {m.dayZeroRuns || 0}회 · 패배 뒤 재도전 {m.retry || 0}회</p>
      <p>다음 날 {value(m.d1)} · 7일 뒤 {value(m.d7)} · 공유 요청 {m.share || 0}회 중 기기 전달 {m.shared || 0}회</p>
      <p>화면 이탈 {m.hide || 0}회 · 회전 {m.rotate || 0}회 · 재개 {m.resume || 0}회 · 소리 연결 {m.sound || 0}회</p>
      <p>공방 중 화면을 잠갔다가 풀고 가로와 세로로 돌려 보세요. 직접 확인한 것만 표시해 주세요.</p>
      {Object.entries(checks).map(([key,text]) => <label key={key}>
        <input type="checkbox" checked={!!row.checks[id + '-' + key]}
          onChange={e => refresh(alphaCheck(ego,key,e.target.checked))} /> {text}</label>)}
      <button type="button" onClick={saveReport}>두 모드 결과 저장</button>
      <button type="button" onClick={() => refresh(setAlpha(false))}>검수 기록 삭제 및 중지</button>
    </>}
  </details>;
}
