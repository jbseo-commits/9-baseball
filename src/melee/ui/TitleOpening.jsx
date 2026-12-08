import React, { useEffect, useRef, useState } from 'react';
import wideFilm from '../../../assets/melee/premiere/opening-wide.mp4';
import tallFilm from '../../../assets/melee/premiere/opening-tall.mp4';
import wideStill from '../../../assets/melee/premiere/opening-wide.webp';
import tallStill from '../../../assets/melee/premiere/opening-tall.webp';

const PORTRAIT = '(orientation: portrait)';
// scripts/melee-gate-opening.py: 24 fps, the arrow meets the blade on frame 36
export const CONTACT_SECONDS = 36 / 24;
const HIT_STOP_MS = 130;

/**
 * The 3.5 s gate film behind the title. `held` keeps it waiting (the cold open is on screen);
 * `onBeat('contact')` fires on the parry frame (after a short hit-stop), `onBeat('rest')` once the film
 * is over, unavailable or stopped, so the title can always settle.
 */
export default function TitleOpening({ interrupted, held = false, onBeat }) {
  const media = useRef(null);
  const beat = useRef(onBeat);
  beat.current = onBeat;
  const [clip, setClip] = useState(null);
  const [visible, setVisible] = useState(false);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const portrait = window.matchMedia(PORTRAIT);
    if (reduced.matches || document.hidden) { beat.current?.('rest'); return undefined; }

    setClip(portrait.matches ? tallFilm : wideFilm);
    const finish = () => setClip(null);
    const hide = () => { if (document.hidden) setClip(null); };
    reduced.addEventListener('change', finish);
    portrait.addEventListener('change', finish);
    document.addEventListener('visibilitychange', hide);
    return () => {
      reduced.removeEventListener('change', finish);
      portrait.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  useEffect(() => {
    if (interrupted) setClip(null);
  }, [interrupted]);

  // whenever the film is gone (ended, failed, rotated, interrupted) the title settles
  const started = useRef(false);
  useEffect(() => {
    if (clip) started.current = true;
    else if (started.current) beat.current?.('rest');
  }, [clip]);

  useEffect(() => {
    const film = media.current;
    if (!film || held) return undefined;

    let live = true;
    let raf = 0;
    let stopTimer = 0;
    let shakeTimer = 0;
    let struck = false;
    const finish = () => { if (live) setClip(null); };
    const deadline = setTimeout(finish, 4000);
    function watch() {
      if (!live) return;
      if (!struck && film.currentTime >= CONTACT_SECONDS) {
        struck = true;
        // hit-stop: hold the contact frame, then let the blow through
        film.pause();
        setShaking(true);
        beat.current?.('contact');
        stopTimer = setTimeout(() => {
          if (!live) return;
          film.play()?.catch(finish);
          shakeTimer = setTimeout(() => { if (live) setShaking(false); }, 200);
        }, HIT_STOP_MS);
        return;
      }
      raf = requestAnimationFrame(watch);
    }
    function playing() {
      clearTimeout(deadline);
      setVisible(true);
      if (!struck) raf = requestAnimationFrame(watch);
    }
    film.addEventListener('playing', playing);
    film.play()?.catch(finish);
    return () => {
      live = false;
      clearTimeout(deadline);
      clearTimeout(stopTimer);
      clearTimeout(shakeTimer);
      setShaking(false);
      cancelAnimationFrame(raf);
      film.removeEventListener('playing', playing);
      film.pause();
      film.removeAttribute('src');
      film.load();
    };
  }, [clip, interrupted, held]);

  return <div className="premiere-opening" data-shaking={shaking} aria-hidden="true">
    <picture>
      <source media={PORTRAIT} srcSet={tallStill} />
      <img className="premiere-cover" src={wideStill} alt="" fetchPriority="high" />
    </picture>
    {clip && !interrupted && <video ref={media} className="premiere-opening-film" data-visible={visible}
      src={clip} muted playsInline preload={held ? 'auto' : 'none'} disablePictureInPicture
      onWaiting={() => { if (visible) setClip(null); }}
      onEnded={() => setClip(null)} onError={() => setClip(null)} onStalled={() => { if (!held) setClip(null); }} />}
  </div>;
}
