import React, { useRef } from 'react';
import music from '../../../assets/melee/bgm/NOTICE.txt?url&no-inline';
import effects from '../../../assets/melee/sfx/NOTICE.txt?url&no-inline';
import cc0 from '../../../assets/melee/bgm/LICENSE-CC0-1.0.txt?url&no-inline';
import impact from '../../../assets/melee/sfx/LICENSE-Kenney-impact-sounds.txt?url&no-inline';
import rpg from '../../../assets/melee/sfx/LICENSE-Kenney-rpg-audio.txt?url&no-inline';
import uiFonts from '../../../assets/melee/premiere/fonts/UI-OFL.txt?url&no-inline';
import pixelFxLicense from '../../vendor/pixelfx/LICENSE?url&no-inline';
import pixelFxNote from '../../vendor/pixelfx/NOTICE.md?url&no-inline';
import colord from '../../../assets/melee/licenses/colord-2.9.6-LICENSE.txt?url&no-inline';
import wordmark from '../../../assets/melee/premiere/fonts/OFL.txt?url&no-inline';

const soundSources = [[music, '전투 음악 출처'], [effects, '전투 효과음 출처'], [cc0, 'CC0 1.0 전문'],
  [impact, 'Kenney Impact Sounds 원문'], [rpg, 'Kenney RPG Audio 원문']];
const fontSources = [[uiFonts, '본문·화면 서체 4종'], [wordmark, '제목 서체 Song Myung']];

function sourceLinks(sources) {
  return <ul>{sources.map(([url, label]) => <li key={url}>
    <a href={url} target="_blank" rel="noreferrer">{label}</a>
  </li>)}</ul>;
}

export default function GameNotices() {
  const dialog = useRef(null);
  return <div className="premiere-sound-credits">
    <button type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>저장·출처 안내</button>
    <dialog className="premiere-preview premiere-notices" ref={dialog} aria-labelledby="notices-title">
      <header><h2 id="notices-title">저장·출처 안내</h2>
        <form method="dialog"><button type="submit">닫기</button></form></header>
      <h3>원정 저장</h3>
      <p>덱 원정은 이 브라우저에 자동 저장됩니다. 전투 도중 닫으면 전투 시작 지점에서 이어집니다. 다른 기기에서는 이어지지 않으며, 사이트 데이터를 지우면 진행 기록도 지워집니다.</p>
      <p>저장 실패 안내가 뜨면 탭을 열어 둔 채 ‘다시 저장’을 누르세요. 다른 탭에서 기록이 바뀌었다면 ‘최신 기록 불러오기’를 누르세요.</p>
      <h3>음악·효과음</h3>{sourceLinks(soundSources)}
      <h3>글꼴</h3>{sourceLinks(fontSources)}
      <h3>소프트웨어</h3>
      {sourceLinks([
        ...(import.meta.env.PROD ? [[`${import.meta.env.BASE_URL}assets/melee/software-licenses.txt`, '이 빌드의 오픈소스 라이선스']] : []),
        [colord, '@pixi/colord 2.9.6 MIT 전문'], [pixelFxLicense, 'pixelfx MIT 전문'], [pixelFxNote, 'pixelfx 출처'],
      ])}
      <h3>게임 아트</h3><p>이 게임은 생성형 이미지 도구로 제작한 아트를 사용합니다.</p>
    </dialog>
  </div>;
}
