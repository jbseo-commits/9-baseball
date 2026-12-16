import React, { useId, useLayoutEffect, useRef } from 'react';

// Return to the trigger on cancellation. Release the modal even if a stale
// checkpoint blocks the transition, so the recovery action remains reachable.
export function ExpeditionConfirm({ title, children, cancel, confirm, onCancel, onConfirm }) {
  const ref = useRef(null);
  const heading = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('button').focus();
    return () => dialog.close();
  }, []);
  return <dialog className="run-confirm" aria-labelledby={heading} aria-describedby={heading + '-body'} ref={ref}
    onCancel={event => { event.preventDefault(); onCancel(); }}>
    <h2 id={heading}>{title}</h2>
    <p id={heading + '-body'}>{children}</p>
    <div>
      <button type="button" className="deck-run-primary" onClick={onCancel}>{cancel}</button>
      <button type="button" className="run-risk" onClick={onConfirm}>{confirm}</button>
    </div>
  </dialog>;
}
