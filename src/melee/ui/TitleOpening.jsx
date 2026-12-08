import React, { useEffect, useRef, useState } from 'react';
import wideFilm from '../../../assets/melee/premiere/opening-wide.mp4';
import tallFilm from '../../../assets/melee/premiere/opening-tall.mp4';
import wideStill from '../../../assets/melee/premiere/opening-wide.webp';
import tallStill from '../../../assets/melee/premiere/opening-tall.webp';

const PORTRAIT = '(orientation: portrait)';

export default function TitleOpening({ interrupted }) {
  const media = useRef(null);
  const [clip, setClip] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const portrait = window.matchMedia(PORTRAIT);
    if (reduced.matches || document.hidden) return undefined;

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

  useEffect(() => {
    const film = media.current;
    if (!film) return undefined;

    let live = true;
    const finish = () => { if (live) setClip(null); };
    const deadline = setTimeout(finish, 4000);
    function playing() {
      clearTimeout(deadline);
      setVisible(true);
    }
    film.addEventListener('playing', playing, { once: true });
    film.play()?.catch(finish);
    return () => {
      live = false;
      clearTimeout(deadline);
      film.removeEventListener('playing', playing);
      film.pause();
      film.removeAttribute('src');
      film.load();
    };
  }, [clip, interrupted]);

  return <div className="premiere-opening" aria-hidden="true">
    <picture>
      <source media={PORTRAIT} srcSet={tallStill} />
      <img className="premiere-cover" src={wideStill} alt="" fetchPriority="high" />
    </picture>
    {clip && !interrupted && <video ref={media} className="premiere-opening-film" data-visible={visible}
      src={clip} muted playsInline preload="none" disablePictureInPicture
      onWaiting={() => { if (visible) setClip(null); }}
      onEnded={() => setClip(null)} onError={() => setClip(null)} onStalled={() => setClip(null)} />}
  </div>;
}
