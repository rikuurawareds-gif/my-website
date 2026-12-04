const fs=require('fs'),path=require('path');
const base=process.argv[2];
const src=fs.readFileSync(path.join(base,'explainer.html'),'utf8');
const css=src.match(/<style>([\s\S]*?)<\/style>/)[1];
let js=src.slice(src.indexOf('var TR='),src.indexOf('var cur=0'));
const A=(d,html,cls)=>`<div class="a ${cls||''}" data-d="${d}">${html}</div>`;
const S=(d,html)=>`<span class="a" style="display:inline-block" data-d="${d}">${html}</span>`;
const TRS=eval(js+";TR");
// 動画用の CSS: 1920x1080 に固定、ライトテーマのみ、clamp を固定値に
let vcss=css.replace(/@media \(prefers-color-scheme: dark\)[\s\S]*?\}\}/,'').replace(/:root\[data-theme="dark"\]\{[\s\S]*?\}/,'')
 .replace(/--sans:[^;]+;/,'--sans:"Noto Sans JP",sans-serif;').replace(/--mono:[^;]+;/,'--mono:"IBM Plex Mono",monospace;')
 .replace(/clamp\(([^,]+),[^,]+,([^)]+)\)/g,(m,a,b)=>{const n=parseFloat(b);return Math.round(n*1.9)+'px'})
 .replace(/\.a\{[^}]*\}/,'').replace(/@keyframes[^}]*\}\}?/g,'').replace(/@media \(prefers-reduced-motion[^}]*\}[^}]*\}/g,'')
 .replace(/\.meter b\{[^}]*\}/,'.meter b{display:block;height:100%;background:var(--accent);width:var(--w);transform-origin:left center}')
 .replace(/@media \(max-width:640px\)[^\n]*\n/,'');
TRS.forEach((tr,vi)=>{
  let t=0,scenes='';
  tr.scenes.forEach((s0,si)=>{ const s=Object.assign({},s0,{t:Math.round(s0.t*1.35)});
    scenes+=`<section id="s${si+1}" class="clip scene-wrap" data-start="${t}" data-duration="${s.t}" data-track-index="0">
  <div class="scene">${s.h}</div>
  <div class="caption">${s.c}</div>
  <div class="note">※画面はイメージです。会社名・数値はすべて架空です</div>
</section>\n`;
    t+=s.t;
  });
  const html=`<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1920, height=1080" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
${vcss}
*{box-sizing:border-box}
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:var(--bg)}
#root{width:1920px;height:1080px;position:relative;font-family:var(--sans);color:var(--ink);background:var(--bg)}
.scene-wrap{position:absolute;inset:0}
.scene{position:absolute;left:120px;right:120px;top:90px;bottom:250px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.caption{position:absolute;left:0;right:0;bottom:0;height:170px;padding:0 140px;font-size:46px;min-height:0}
.note{position:absolute;right:140px;bottom:186px;font-size:20px;color:var(--muted)}
.brand{position:absolute;left:120px;top:30px;font-size:30px;font-weight:700;color:var(--accent)}
.box,.room,.req,.article{border-radius:14px}
.box{padding:20px 24px}.req{padding:22px 26px;border-width:3px}.article{padding:24px 28px}
.title{font-size:84px}
.big{font-size:64px}
.meter{height:20px;border-radius:10px}
.av{width:56px;height:56px;font-size:22px}
.bub{padding:12px 18px;border-radius:12px}
table.t th,table.t td{padding:8px 12px}
.check .c{width:36px;height:36px;font-size:20px}
.btns span{padding:6px 20px;border-width:2px}
.tag{padding:4px 16px;font-size:28px;white-space:normal;display:inline-block}
#root{font-size:30px}
.msg{font-size:30px}
.box,.room,.req,.article{font-size:32px}
table.t{font-size:28px}
.foot{font-size:28px}
.bub .who{font-size:26px}
.note{font-size:28px}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${t}" data-width="1920" data-height="1080">
<div class="brand clip" id="brand" data-start="0" data-duration="${t}" data-track-index="1">アフィまかせ</div>
${scenes}</div>
<script>
const tl = gsap.timeline({ paused: true });
document.querySelectorAll('.scene-wrap').forEach(function(sec){
  var st=parseFloat(sec.getAttribute('data-start')), du=parseFloat(sec.getAttribute('data-duration'));
  tl.fromTo(sec.querySelector('.caption'),{opacity:0,y:20},{opacity:1,y:0,duration:0.35,ease:'power2.out'},st+0.1);
  sec.querySelectorAll('.a').forEach(function(el){
    var d=parseFloat(el.getAttribute('data-d')||'0')/1000;
    tl.fromTo(el,{opacity:0,y:16},{opacity:1,y:0,duration:0.45,ease:'power2.out'},st+0.3+d);
  });
  sec.querySelectorAll('.meter b').forEach(function(el){
    tl.fromTo(el,{scaleX:0},{scaleX:1,duration:1.2,ease:'power2.out'},st+1.2);
  });
  tl.fromTo(sec.querySelector('.scene'),{scale:1},{scale:1.035,duration:du-0.4,ease:'none'},st);
  tl.to(sec.querySelector('.scene'),{opacity:0,duration:0.3,ease:'power1.in'},st+du-0.35);
});
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>`;
  const dir=path.join(base,'hf'+(vi+1));
  if(!fs.existsSync(dir)){fs.mkdirSync(dir);for(const f of ['hyperframes.json','meta.json','package.json','AGENTS.md','CLAUDE.md'])fs.copyFileSync(path.join(base,'hf',f),path.join(dir,f));}
  fs.writeFileSync(path.join(dir,'index.html'),html);
  console.log(dir,t+'s',tr.scenes.length+' scenes');
});
