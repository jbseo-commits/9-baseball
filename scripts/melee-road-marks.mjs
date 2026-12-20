// The symbol itself is drawn inside a 14px square. Leave a pixel for the
// walnut-ink outline on each side. Each letter below fills one square.
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePNG } from './lib/png.mjs';

const ink = {
  '#':'1a1218', n:'202437', i:'39435d', a:'627894', s:'95b5c4', l:'d9e3de',
  b:'52373e', c:'8b4e34', o:'b87541', g:'e1a456', y:'ffdb88', w:'fff7d5',
  d:'662338', r:'bf353b', f:'f45932', t:'ff9956',
  v:'1d5a5f', j:'349588', k:'7fdfbc', u:'bafad7', p:'935d82', h:'d096aa',
};
const art = {};
const plate = (name, rows) => {
  const lines = rows.trimEnd().split('\n').slice(1);
  if (lines.length > 14 || lines.some(line => line.length > 14) || art[name]) throw Error(name);
  const pixels = Array.from({length:16},()=>Array(16).fill('.'));
  lines.forEach((line,y)=>[...line].forEach((key,x)=>{
    if (key === '.') return;
    if (!ink[key]) throw Error(name+' '+key);
    pixels[y+1][x+1] = key;
  }));
  for (let y=1;y<=14;y++) for (let x=1;x<=14;x++) {
    if (pixels[y][x] === '.' || pixels[y][x] === '#') continue;
    for (const [u,v] of [[x-1,y],[x,y-1],[x+1,y],[x,y+1]]) {
      if (pixels[v][u] === '.') pixels[v][u] = '#';
    }
  }
  art[name] = pixels;
};

// Travel and memory
plate('turn',`
......ww
.....wygg
....wy..go
...wy....go
..yy..kk..go
.yy..kujv..go
wy..kujvjv..og
gy..vkjjvv..oc
.og..vjvv..oc
..og..vv..og
...og....oy
....og..oy
.....oyyo
......go`);
plate('heart',`
..uuu....kkk
.uwkkk..kuukk
uwkkkjjkkukkjj
ukujkkjkkkkjjj
ukjjjkkkkkjjjv
kkjkkkkkkjjjvv
.kkkkkkkjjjvv
..kkkjjjjjvv
...kkjjjjvv
....kjjjvv
.....jjvv
......vv`);
plate('wound',`
..wyy....tt
.ywttf..tttf
wtfftr#tfffrd
tfffr#ffffrrrd
tftrd.#ffrrrdd
tfrd.#ffrrrdd
.rrd#fffrrdd
..rd.d#rrdd
...d.d#rdd
....d#rdd
.....#dd..f
..........tt
.........yft
..........r`);
plate('scroll',`
.wwyyy..yyyww
wywwwwggwygyyy
wgcooyyyyoogog
wywyygogywygyg
wyyyygocyyyggg
wocccyocgoooyg
wywwygocyyyyyg
yygggyocggyggg
yoccgyocgcocgg
gyyyygocgyyygo
ogggygocgygggo
cbbocgggoccbbc
....cgygoc
......go`);
plate('rest',`
......y
......wy
.....wyt
....yytff
....ytftff..y
..t.ttyytf.yr
..fytywyfttfr
.tyftwyytffrd
.yftwywwtfrrd
.tftyyyytfrd
..rftyyytrd
...dorrrrd
.gygooc#coogg
.ccooygggoocc`);
plate('leave',`
wyyyyygg
ygoccgoo
yg....c
yg......y
yg......yy
yg.......yy
yg..wwwwwwyyyo
yg..gggggyyygo
yg.......ygo
yg......ygo
yg......go
yg....c
yygggggo
ogggggoo`);
plate('skip',`
............ww
ww....yy....wy
ywy...ywy...yy
.gwy...gwy..yy
..gwy...gwy.yy
...gwy...gwygg
....ywg...gygg
...oyy...oyogg
..oyy...oyo.gg
.ogy...ogo..go
ogy...ogo...go
og....og....go
............oo`);
plate('link',`
........wyyyg
.......wyggggo
......wy....oo
.....wy.....og
.....gg..u..og
........uk.og
..wyy..uk.og
.wy...uj.og
wy...uj
yg..uj..yg
yg.....yo
og....yo
.ogggyo
..oooc`);

// The body of the blade, the dangerous cost and the next card.
plate('cut',`
...........www
..........wwls
.........wwlsa
........wwlsa
.......wwlsa
......wwlsa
.y...wwlsa
.wg.wwlsa
..yglssa
...ygya
..goyyg
.gcb..go
wyb....o
gg`);
plate('price',`
......yy
......wt
.....wttf
....wtttfr
...wttffffr
..yttffffrrd
.yttfffffrrrd
.twfffffrrrrd
.tfffffrrrrdd
.frrffrrrrddd
..rffrrrdddd
...rrrddddd
.....rddd`);
plate('draw',`
...wwyyyg.k
...wgnig.ukk
...ygna.ukujj
.woygn.uuukjjv
.ysygn...kk
.yaaoi...jj
.yaayyyyyjj
.ysaygoocjv
.ylsgnnnggo
.ylaynynggo
.yaiyninggo
.yoooggggoo
..coogggggg
...ccccccc`);
plate('power',`
.......wwyyyy
......wwyyygo
.....wwyyyo
....wwyyyo
...wwyyyo
..wwyyygo
.wyyyyyyygggo
yyggggyyyggc
.ccc.yyyggc
....yyygoc
...yyygc
..yygoc
..yoc
.oo`);
plate('stack',`
.....uul
...uukkjjs
.uwkkkjjjvvv
..uukjjjvvv
....kjjvv
.u...vv...uy
.ku......ujj
..kku..ujjv
....kkjjv
.y...vv....g
.ygg.....yyg
..oggg.gggc
....cgggc
......o`);
plate('spent',`
....wyyygg
...wyoooyg
...ygnnnog..t
...ygygnog.t
...ygoynoy.ff
...ygnnyg.ff..
...ggggg.yfr
..cggcc.ytfrr
..dcc..tyyyrd
...d.y.tyyfrd
.ft..tyyyfrd
.r...fftfrr
...r..drrd
.......d`);

plate('guard',`
.....wwwy
..wwwyygyyyg
wyggyygyyyyggg
ygukkkkkvjjjgo
yguujkkjvjvvgo
ygukkkkjvjvvgo
ygkkkkkjvjvvgo
.gukkkkjvjvgo
.gukkkkjvvvgo
..gkukjjvvgo
...gkkjvvgo
....ggjjgo
.....gggo
......go`);
plate('point',`
......ww....yy
....wwywgg.yy
..yyooyoooyy
.yyo..y..yoog
.yo..yyyyo..g
wo..yyyoo...co
wwyyyowgyyygoo
yg..ogyo....co
.o..oogo....o
.o....o....go
..gg..o...go
...cggggggo
......go`);
plate('vow',`
...fttf....ww
..tt......wwls
.ft......wwla
.t......wwla
ft.....wwla..y
f.y...wwla...t
r..y.wwla....t
r...ylli.....t
.r..gyg.....tf
...g..go...tf
..gb......fr
.yb...rrrdd
wy
g`);
plate('forge',`
...w...y..t
....g..o
..o...t
wwwllls..lwllw
ylsssaa..ssyaa
.gsaaaiiaaaggo
..giaaiiiiggc
...nnniiingc
....ngggao
....gaaggo
...gaiaaggo
..yoocccooo
.yygggggggoo
.ogoooococcc`);
plate('step',`
...l
...ss
...yla....ww
...ylaa...yyg
..wyylsa...ygo
..ylslaaa...yo
..yylsnsa...go
..glaaiii..go
.uuygiiiiio
..kgyglssaai
.ukoggyggogooo
..jk.cgggggyyo
....v..cccooco`);
plate('final',`
.....t.....ww
....yt....wls
....yt...wls
.t...y..wls..t
..ft..ywls.ft
...fywwls.yt
.ttywywyyytf
...wwlyttf...
..wwls.yr..rr
.wlls..ftf
wlls....rf
yls.....r
go...r...d
c`);

const size = 16, columns = 5, rows = 4;
const width = size * columns, height = size * rows;
const data = Buffer.alloc(width * height * 4);
const tiles = {};
if (Object.keys(art).length !== columns * rows) throw Error('A plate is missing');
Object.entries(art).forEach(([name,pixels], index) => {
  const col = index % columns, row = Math.floor(index / columns);
  tiles[name] = [col,row];
  pixels.forEach((line,y)=>line.forEach((key,x)=>{
    if (key === '.') return;
    const offset = (row*size+y)*width + col*size+x;
    data.writeUInt32BE(parseInt(ink[key]+'ff',16), offset*4);
  }));
});
const root = 'assets/melee/ui-fx/road/';
mkdirSync(root, { recursive:true });
writeFileSync(root+'marks.png',encodePNG({ width,height,data }));
writeFileSync(root+'marks.json',JSON.stringify({ size,columns,rows,tiles },null,2)+'\n');
