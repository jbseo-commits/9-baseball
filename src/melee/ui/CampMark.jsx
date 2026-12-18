import React from 'react';

// 16×16 pixel sprites for the camp choices, drawn at whole multiples of the grid.
// Each has its own hue-shifted ramp (fire red→cream, iron ink→ice, card crimson/parchment)
// and an outline taken from that ramp's darkest step rather than black.
// The category and its actual effect are always written next to the sprite, including when unavailable.
export function CampMark({ action }) {
  return <svg className="camp-mark" aria-hidden="true" viewBox="0 0 16 16" shapeRendering="crispEdges">
    {action === 'rest' ? <>
      <path fill="#6e1a16" d="M7 1h1v1h-1ZM6 2h1v1h-1ZM8 2h1v1h-1ZM6 3h1v1h-1ZM9 3h1v1h-1ZM12 3h1v1h-1ZM5 4h1v1h-1ZM10 4h1v1h-1ZM12 4h1v1h-1ZM14 4h1v1h-1ZM4 5h1v1h-1ZM11 5h2v1h-2ZM14 5h1v1h-1ZM4 6h1v1h-1ZM13 6h1v1h-1ZM3 7h1v1h-1ZM12 7h1v1h-1ZM3 8h1v1h-1ZM12 8h1v1h-1ZM3 9h1v1h-1ZM12 9h1v1h-1ZM6 10h1v1h-1ZM10 10h1v1h-1ZM7 11h3v1h-3Z" />
      <path fill="#f08a2c" d="M7 2h1v1h-1ZM8 3h1v1h-1ZM6 4h1v1h-1ZM9 4h1v1h-1ZM13 4h1v1h-1ZM13 5h1v1h-1ZM5 6h1v1h-1ZM11 6h1v1h-1ZM5 7h1v1h-1ZM11 7h1v1h-1Z" />
      <path fill="#ffd25a" d="M7 3h1v1h-1ZM7 4h2v1h-2ZM6 5h1v1h-1ZM9 5h1v1h-1ZM6 6h1v1h-1ZM10 6h1v1h-1ZM6 7h1v1h-1ZM10 7h1v1h-1ZM5 8h2v1h-2ZM9 8h2v1h-2ZM6 9h4v1h-4Z" />
      <path fill="#c2401f" d="M5 5h1v1h-1ZM10 5h1v1h-1ZM12 6h1v1h-1ZM4 7h1v1h-1ZM4 8h1v1h-1ZM11 8h1v1h-1ZM4 9h2v1h-2ZM10 9h2v1h-2ZM7 10h3v1h-3Z" />
      <path fill="#fff6dc" d="M7 5h2v1h-2ZM7 6h3v1h-3ZM7 7h3v1h-3ZM7 8h2v1h-2Z" />
      <path fill="#2a1708" d="M2 10h1v1h-1ZM5 10h1v1h-1ZM11 10h1v1h-1ZM14 10h1v1h-1ZM1 11h1v1h-1ZM6 11h1v1h-1ZM10 11h1v1h-1ZM15 11h1v1h-1ZM1 12h1v1h-1ZM7 12h3v1h-3ZM15 12h1v1h-1ZM2 13h2v1h-2ZM8 13h1v1h-1ZM13 13h2v1h-2ZM8 14h1v1h-1ZM7 15h3v1h-3Z" />
      <path fill="#5a3218" d="M3 10h2v1h-2ZM12 10h2v1h-2ZM2 12h1v1h-1ZM14 12h1v1h-1ZM4 13h1v1h-1ZM12 13h1v1h-1ZM7 14h1v1h-1ZM9 14h1v1h-1Z" />
      <path fill="#8f5a2a" d="M2 11h1v1h-1ZM4 11h2v1h-2ZM11 11h2v1h-2ZM14 11h1v1h-1ZM3 12h4v1h-4ZM10 12h4v1h-4ZM5 13h3v1h-3ZM9 13h3v1h-3Z" />
      <path fill="#d39a55" d="M3 11h1v1h-1ZM13 11h1v1h-1Z" />
      <path fill="#2b2f44" d="M1 14h1v1h-1ZM6 14h1v1h-1ZM10 14h1v1h-1ZM15 14h1v1h-1ZM1 15h2v1h-2ZM5 15h2v1h-2ZM10 15h2v1h-2ZM14 15h2v1h-2Z" />
      <path fill="#5b6380" d="M2 14h1v1h-1ZM5 14h1v1h-1ZM11 14h1v1h-1ZM14 14h1v1h-1ZM3 15h2v1h-2ZM12 15h2v1h-2Z" />
      <path fill="#9aa6c0" d="M3 14h2v1h-2ZM12 14h2v1h-2Z" />
    </> : action === 'upgrade' ? <>
      <path fill="#2a1708" d="M13 0h2v1h-2ZM12 1h1v1h-1ZM14 1h1v1h-1ZM11 2h1v1h-1ZM13 2h1v1h-1ZM12 3h1v1h-1ZM11 4h1v1h-1ZM2 13h2v1h-2ZM13 13h2v1h-2ZM1 14h1v1h-1ZM14 14h1v1h-1ZM1 15h14v1h-14Z" />
      <path fill="#ffd25a" d="M1 1h1v1h-1ZM0 2h1v1h-1ZM2 2h1v1h-1ZM1 3h1v1h-1Z" />
      <path fill="#8f5a2a" d="M13 1h1v1h-1ZM12 2h1v1h-1ZM11 3h1v1h-1ZM5 13h7v1h-7ZM2 14h1v1h-1ZM4 14h8v1h-8ZM13 14h1v1h-1Z" />
      <path fill="#fff6dc" d="M1 2h1v1h-1Z" />
      <path fill="#14131f" d="M3 2h7v1h-7ZM2 3h1v1h-1ZM10 3h1v1h-1ZM2 4h1v1h-1ZM10 4h1v1h-1ZM3 5h7v1h-7ZM1 7h14v1h-14ZM0 8h1v1h-1ZM15 8h1v1h-1ZM1 9h2v1h-2ZM14 9h1v1h-1ZM3 10h2v1h-2ZM12 10h2v1h-2ZM5 11h1v1h-1ZM11 11h1v1h-1ZM4 12h2v1h-2ZM11 12h2v1h-2Z" />
      <path fill="#dfe8ff" d="M3 3h7v1h-7ZM1 8h14v1h-14Z" />
      <path fill="#5d6888" d="M3 4h1v1h-1ZM9 4h1v1h-1ZM13 9h1v1h-1ZM6 10h5v1h-5ZM7 11h3v1h-3Z" />
      <path fill="#93a2c2" d="M4 4h5v1h-5ZM3 9h10v1h-10Z" />
      <path fill="#33384f" d="M5 10h1v1h-1ZM11 10h1v1h-1ZM6 11h1v1h-1ZM10 11h1v1h-1ZM6 12h5v1h-5Z" />
      <path fill="#5a3218" d="M4 13h1v1h-1ZM12 13h1v1h-1Z" />
      <path fill="#d39a55" d="M3 14h1v1h-1ZM12 14h1v1h-1Z" />
    </> : <>
      <path fill="#1c0f16" d="M3 1h8v1h-8ZM2 2h1v1h-1ZM11 2h1v1h-1ZM2 3h1v1h-1ZM11 3h1v1h-1ZM2 4h1v1h-1ZM6 4h8v1h-8ZM2 5h1v1h-1ZM5 5h1v1h-1ZM14 5h1v1h-1ZM2 6h1v1h-1ZM5 6h1v1h-1ZM14 6h1v1h-1ZM2 7h1v1h-1ZM5 7h1v1h-1ZM14 7h1v1h-1ZM2 8h1v1h-1ZM5 8h1v1h-1ZM14 8h1v1h-1ZM2 9h1v1h-1ZM5 9h1v1h-1ZM3 10h3v1h-3ZM5 11h1v1h-1ZM5 12h1v1h-1ZM5 13h1v1h-1ZM6 14h6v1h-6Z" />
      <path fill="#7a2a2a" d="M3 2h1v1h-1ZM10 2h1v1h-1ZM3 9h1v1h-1Z" />
      <path fill="#b84838" d="M4 2h6v1h-6ZM3 3h1v1h-1ZM10 3h1v1h-1ZM3 4h1v1h-1ZM3 5h1v1h-1ZM3 6h1v1h-1ZM3 7h1v1h-1ZM3 8h1v1h-1ZM4 9h1v1h-1Z" />
      <path fill="#e07a50" d="M4 3h6v1h-6ZM4 4h1v1h-1ZM4 5h1v1h-1ZM4 6h1v1h-1ZM4 7h1v1h-1ZM4 8h1v1h-1Z" />
      <path fill="#efe3c6" d="M6 5h8v1h-8ZM6 6h1v1h-1ZM13 6h1v1h-1ZM6 7h1v1h-1ZM13 7h1v1h-1ZM6 8h1v1h-1ZM13 8h1v1h-1ZM6 9h1v1h-1ZM6 10h1v1h-1ZM6 11h1v1h-1ZM6 12h1v1h-1ZM6 13h2v1h-2Z" />
      <path fill="#c9b48c" d="M7 6h6v1h-6ZM7 7h6v1h-6ZM7 8h6v1h-6ZM7 9h2v1h-2ZM7 10h1v1h-1ZM7 11h1v1h-1ZM7 12h1v1h-1ZM8 13h1v1h-1Z" />
      <path fill="#7a1414" d="M9 9h5v1h-5ZM8 10h1v1h-1ZM14 10h1v1h-1ZM8 11h1v1h-1ZM14 11h1v1h-1ZM8 12h1v1h-1ZM14 12h1v1h-1ZM9 13h5v1h-5Z" />
      <path fill="#ff5a4a" d="M9 10h5v1h-5ZM9 11h1v1h-1ZM13 11h1v1h-1ZM9 12h5v1h-5Z" />
      <path fill="#fff6dc" d="M10 11h3v1h-3Z" />
    </>}
  </svg>;
}
