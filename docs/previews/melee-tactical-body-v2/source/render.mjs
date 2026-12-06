import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createScene} from './scene.mjs';
import {WIDTH,HEIGHT,DURATION,DEMO,SHOTS,prediction,visibleState} from './model.mjs';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const here=path.dirname(fileURLToPath(import.meta.url)),out=path.resolve(here,'..');
for(const[f,n]of[['game-sans.otf','GameSans'],['game-serif.otf','GameSerif']])GlobalFonts.registerFromPath(path.join(here,'assets',f),n);
const [background,hero,archer]=await Promise.all(['ruined-gate.png','hero-poses.png','archer-poses-v2.png'].map(f=>loadImage(path.join(here,'assets',f))));
const canvas=createCanvas(WIDTH,HEIGHT),scene=createScene(canvas.getContext('2d'),{background,hero,archer},createCanvas);
const stills=[.55,1.4,1.9,2.45,3.05,3.5,4.5,5.2,6.0,7.06,7.87,8.20,8.76,10.1];
fs.mkdirSync(path.join(out,'qa'),{recursive:true});
for(const t of stills){scene.draw(t);fs.writeFileSync(path.join(out,'qa',`frame_${t.toFixed(2)}.png`),canvas.toBuffer('image/png'));}
scene.draw(7.87,{noUI:true});fs.writeFileSync(path.join(out,'qa','parry_without_ui.png'),canvas.toBuffer('image/png'));
fs.writeFileSync(path.join(out,'replay.json'),JSON.stringify({demo:DEMO,predictions:SHOTS.map(e=>prediction(e)),contacts:scene.contacts,final:visibleState(DURATION)},null,2));
if(process.argv.includes('--stills')){console.log(JSON.stringify({stills:stills.length,seed:DEMO.seed,contacts:scene.contacts}));process.exit(0);}
const gif=process.argv.includes('--gifmaster'),fps=gif?25:60,target=path.join(out,gif?'body_bound_master.mkv':'body_bound_silent.mp4');
const codec=gif?['-c:v','ffv1','-level','3','-pix_fmt','bgr0']:['-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart'];
const ff=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size',`${WIDTH}x${HEIGHT}`,'-framerate',String(fps),'-i','pipe:0','-an',...codec,target],{stdio:['pipe','inherit','inherit']});
ff.stdin.on('error',e=>{console.error(e);process.exitCode=1;});
const total=Math.round(fps*DURATION);
for(let i=0;i<total;i++){scene.draw(i/fps);if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');if(i%120===0)console.log(`Frames ${i}/${total}`);}
ff.stdin.end();const[code]=await once(ff,'close');if(code!==0)throw Error(`Encoder failed ${code}`);console.log(JSON.stringify({target,fps,seconds:DURATION,width:WIDTH,height:HEIGHT}));
