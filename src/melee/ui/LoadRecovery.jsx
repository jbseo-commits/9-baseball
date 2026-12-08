import React, { useEffect, useRef } from 'react';

export function LoadRecovery({ title = '게임 화면을 불러오지 못했습니다', resume, onBack, backLabel = '지도' }) {
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);

  function reload() {
    const url = new URL(window.location.href);
    if (resume) url.search = new URLSearchParams(resume).toString();
    url.searchParams.set('reload', Date.now().toString(36));
    window.location.replace(url.href);
  }

  return <main className="melee-recovery">
    <section aria-labelledby="melee-recovery-title">
      <h1 id="melee-recovery-title" ref={heading} tabIndex={-1}>{title}</h1>
      <p>연결을 확인하고 최신 화면을 다시 불러오세요.</p>
      <div>
        <button type="button" onClick={reload}>다시 불러오기</button>
        {onBack && <button type="button" onClick={onBack}>{backLabel}</button>}
      </div>
    </section>
  </main>;
}

export class LoadBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback === undefined ? <LoadRecovery /> : this.props.fallback;
  }
}
