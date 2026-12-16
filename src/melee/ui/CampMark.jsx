import React from 'react';

// Tiny cut-paper emblems on a 24x24 grid. The category and its actual
// effect are always written next to the emblem, including when unavailable.
export function CampMark({ action }) {
  return <svg className="camp-mark" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" shapeRendering="crispEdges">
    {action === 'rest' ? <>
      <path d="M11 1h2v3h2v3h2v4h2V8h1v8h-2v2H6v-2H4V9h2v3h2V8h2V6h2V4h-1Z" />
      <path fill="#fff2b0" d="M12 9h1v3h2v2h1v3h-2v1h-4v-1H8v-3h2v-2h2Z" />
      <path fill="#ba8261" d="M2 18h5v1h10v-1h5v3h-6v1H8v-1H2Z" />
    </> : action === 'upgrade' ? <>
      <path d="M2 9h8V7h12v5h-3v2h-3v3h2v2h2v2H6v-2h2v-2h2v-3H7v-1H5v-1H3v-1H2Z" />
      <path fill="#fff4cd" d="M2 9h8V7h12v2H11v2H3v-1H2ZM7 1h1v2h2v1H8v2H7V4H5V3h2ZM16 2h2v2h-2Z" />
    </> : <>
      <path d="M4 4h11v2H6v11H4ZM8 8h13v13H8Z" />
      <path fill="#15171f" d="M10 10h9v9h-9Z" />
      <path fill="#fff3dd" d="M11 14h7v2h-7Z" />
    </>}
  </svg>;
}
