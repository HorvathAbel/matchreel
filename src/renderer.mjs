import { WORDS, initials, resultHeadline, sceneAt, timeline, esc, outputSize } from "./engine.mjs";

export const PALETTES = {
  stadium: { bg: "#0b1714", bg2: "#153c30", fg: "#f5f7ef", muted: "#b5c8bd", panel: "#ffffff12", line: "#ffffff" },
  paper: { bg: "#f2ecdf", bg2: "#e2d8c3", fg: "#171b19", muted: "#55594f", panel: "#0000000d", line: "#171b19" },
  neon: { bg: "#100b24", bg2: "#35145c", fg: "#ffffff", muted: "#cbbfe8", panel: "#ffffff12", line: "#ffffff" },
  broadcast: { bg: "#0a1428", bg2: "#12325d", fg: "#ffffff", muted: "#b6c8e3", panel: "#ffffff12", line: "#ffffff" }
};
const FONT = "Arial, Helvetica, sans-serif";
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const back = x => { const t = clamp(x) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };

export function contrast(hex) {
  const n = parseInt(String(hex || "#000000").slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#101410" : "#ffffff";
}

// Halvány vagy világos csapatszínek olvashatósága: a világos témán sötét keretet kapnak.
function accent(p, c) {
  if (p.theme !== "paper") {
    const n = parseInt(c.slice(1), 16);
    const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255));
    return l < 65 ? "#f5f7ef" : c;
  }
  const n = parseInt(c.slice(1), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255));
  return l > 120 ? "#315d17" : c;
}

function court(sport) {
  // 100 x 64-es pálya, útvonalakkal.
  const rect = "M0 0H100V64H0Z";
  const circle = (x, y, r) => "M" + (x-r) + " " + y + "a" + r + " " + r + " 0 1 0 " + (2*r) + " 0a" + r + " " + r + " 0 1 0 " + (-2*r) + " 0";
  if (sport === "tennis") return rect + "M0 7H100M0 57H100M50 0V64M22 7V57M78 7V57M22 32H78";
  if (sport === "padel") return rect + "M50 0V64M20 0V64M80 0V64M20 32H80";
  if (sport === "pickleball") return rect + "M50 0V64M34 0V64M66 0V64M0 32H34M66 32H100";
  if (sport === "tabletennis") return rect + "M50 0V64M0 32H100";
  if (sport === "volleyball") return rect + "M50 0V64M33 0V64M67 0V64";
  if (sport === "basketball") return rect + "M50 0V64" + circle(50,32,8) + "M0 22H19V42H0M100 22H81V42H100M0 8H12A25 25 0 0 1 12 56H0M100 8H88A25 25 0 0 0 88 56H100";
  if (sport === "futsal") return rect + "M50 0V64" + circle(50,32,7) + "M0 16A16 16 0 0 1 0 48M100 16A16 16 0 0 0 100 48";
  return rect + "M50 0V64" + circle(50,32,9) + "M0 14H16V50H0M100 14H84V50H100M0 24H6V40H0M100 24H94V40H100";
}

export function logicalSize(aspect) { return outputSize(aspect, 720); }

/** Közös jelenetleírás Canvas- és SVG-export hoz. */
export function buildScene(p, time) {
  const { width: W, height: H } = logicalSize(p.aspect);
  const pal = PALETTES[p.theme] || PALETTES.stadium;
  const w = WORDS[p.lang] || WORDS.en;
  const wide = W > H;
  const tall = H / W > 1.5;
  const sc = sceneAt(p, time);
  const items = [];
  const add = o => { items.push(o); return o; };
  const rect = (x,y,ww,hh,fill,o={}) => add({type:"rect",x,y,w:ww,h:hh,fill,...o});
  const circle = (x,y,r,fill,o={}) => add({type:"circle",x,y,r:Math.max(0,r),fill,...o});
  const path = (d,o={}) => add({type:"path",d,...o});
  const text = (s,x,y,size,o={}) => {
    if (s === null || s === undefined || String(s) === "") return;
    add({type:"text",text:String(s),x,y,size,fill:pal.fg,weight:800,align:"center",maxWidth:W-88,...o});
  };

  add({type:"background", x:0,y:0,w:W,h:H,fill:pal.bg,fill2:pal.bg2});
  if (p.photo) {
    add({type:"image",key:"photo",x:-20,y:-20,w:W+40,h:H+40,cover:true,zoom:1+0.06*(time/p.duration)});
    rect(0,0,W,H,pal.bg,{alpha:p.theme==="paper"?0.80:0.72});
  }

  // Mozgó pályavonalak és fénycsíkok.
  const cw = wide ? W * 1.05 : Math.max(W * 1.65, H * 1.15);
  const ch = cw * .64;
  path(court(p.sport), {stroke:pal.line,sw:2,alpha:p.photo ? .07 : .11,fill:"none",
    transform:{x:(W-cw)/2+Math.sin(time*.4)*18,y:(H-ch)/2+Math.cos(time*.35)*14,sx:cw/100,sy:ch/64}});
  for (let i=0;i<5;i++) {
    const x = ((i*W/3.4 + time*(35+i*8)) % (W+500))-250;
    path("M"+(x)+" 0h"+(18+i*9)+"l-240 "+H+"h-"+(18+i*9)+"Z", {fill:i%2?p.awayColor:p.homeColor,alpha:p.theme==="paper"?.13:.055});
  }
  if (p.theme === "broadcast") {
    rect(0,0,W,14,p.homeColor); rect(0,H-14,W,14,p.awayColor);
  }
  if (p.theme === "neon") {
    circle(W*.1,H*.25,180,"none",{stroke:p.homeColor,sw:2,alpha:.25});
    circle(W*.92,H*.78,230,"none",{stroke:p.awayColor,sw:2,alpha:.25});
  }

  const start = items.length;
  const appear = (delay=0) => ease((sc.local-delay)/.48);

  // Fejléc
  const safeTop = tall ? 92 : wide ? 34 : 38;
  const safeBottom = tall ? 112 : wide ? 30 : 32;
  const headerY = safeTop + 20;
  const a0 = appear();
  text((p.competition || w.sports[p.sport]).toUpperCase(), W/2, headerY, wide?18:20,
    {fill:pal.muted,weight:700,alpha:a0,spacing:2.2,maxWidth:W-120});

  const top = headerY + 34;
  const bottom = H - safeBottom - 40;
  const cy = (top+bottom)/2;

  function badge(side,x,y,r,alpha=1) {
    const c = side==="home"?p.homeColor:p.awayColor;
    const key = side==="home"?"homeLogo":"awayLogo";
    circle(x,y,r+9,"none",{stroke:c,sw:2,alpha:alpha*.45});
    if(p[key]) {
      circle(x,y,r,p.theme==="paper"?"#fffdf7":"#f5f5ef",{alpha});
      add({type:"image",key,x:x-r*.72,y:y-r*.72,w:r*1.44,h:r*1.44,alpha});
    } else {
      circle(x,y,r,c,{alpha});
      text(initials(p[side]),x,y+r*.25,r*.72,{fill:contrast(c),alpha,weight:900,maxWidth:r*1.55});
    }
  }

  function pill(label,x,y,fill,fg,alpha=1,size=20) {
    const pw=Math.min(W-80,Math.max(130,String(label).length*size*.68+52));
    rect(x-pw/2,y-size-9,pw,size+27,fill,{r:4,alpha});
    text(label,x,y+5,size,{fill:fg,alpha,maxWidth:pw-24,spacing:1.5,weight:800});
  }

  const title = w[p.mode];
  const meta = [p.date,p.venue].filter(Boolean).join("  ·  ");

  function teams(y, opts={}) {
    const result=!!opts.result;
    const digitCount=result?String(p.homeScore??'').length+String(p.awayScore??'').length:0;
    const r = opts.r || (wide?76:tall?(digitCount>=4?78:90):(digitCount>=4?74:82));
    const left = W*(wide?.23:.22), right=W*(wide?.77:.78);
    const a=appear(.05), b=appear(.14);
    const shift=1-a;
    badge("home",left-shift*110,y,r,a);
    badge("away",right+(1-b)*110,y,r,b);
    const nameSize=wide?34:tall?38:30;
    const nameW=wide?W*.32:W*.36;
    // A csapatnevek két sorra törhetők.
    const nameLines=(name)=>{
      const s=String(name).toUpperCase();
      const limit=wide?15:11;
      if(s.length<=limit)return [s];
      const words=s.split(" ");
      let best=null;
      for(let i=1;i<words.length;i++){
        const l=words.slice(0,i).join(" "), rr=words.slice(i).join(" ");
        const m=Math.max(l.length,rr.length);
        if(!best||m<best.m)best={m,l:[l,rr]};
      }
      return best?best.l:[s];
    };
    for(const [side,x,al] of [["home",left,a],["away",right,b]]) {
      const ls=nameLines(p[side]);
      ls.forEach((l,i)=>text(l,x,y+r+48+i*(nameSize+4),nameSize,{alpha:al,maxWidth:nameW+ (wide?20:10)}));
    }
    const centerA=appear(.35);
    if(result) {
      const k=ease((sc.local-.2)/.85);
      const hs=k>=1?p.homeScore:Math.round((p.homeScore||0)*k);
      const as=k>=1?p.awayScore:Math.round((p.awayScore||0)*k);
      const label=String(hs)+" : "+String(as);
      const pop=sc.local<.2?0:Math.max(.01,back((sc.local-.2)/.55));
      const size=(wide?122:tall?116:86)*Math.min(1.05,pop||.01);
      const gap=(right-left)-2*(r+18);
      // A legszélesebb várható karakterek alapján is maradjon hely a címerek között.
      const estimated=Array.from(label).reduce((a,ch)=>a+(ch==="1"?.62:ch===" "?.28:ch===":"?.34:.72),0)*size;
      const fit=Math.min(1,gap/Math.max(1,estimated));
      text(label,W/2,y+size*fit*.34,size*fit,{alpha:centerA,weight:900,maxWidth:gap});
    } else {
      circle(W/2,y,wide?52:44,pal.fg,{alpha:centerA});
      text(w.vs,W/2,y+12,wide?36:30,{fill:pal.bg,alpha:centerA,weight:900,maxWidth:76});
    }
  }

  if(sc.id==="intro") {
    const a=appear(.02);
    const big=wide?112:tall?112:88;
    pill(w.sports[p.sport].toUpperCase(),W/2,cy-(wide?115:tall?215:150),p.homeColor,contrast(p.homeColor),a,18);
    const slide=(1-a)*80;
    text(title,W/2,cy+28+slide,big,{alpha:a,weight:900,italic:true,maxWidth:W-80,spacing:-1});
    const b=appear(.22);
    const lineW=(W-120)*(wide?.55:.8)*b;
    rect(W/2-lineW/2,cy+65,lineW*.49,6,p.homeColor,{alpha:b});
    rect(W/2+lineW*.01,cy+65,lineW*.49,6,p.awayColor,{alpha:b});
    const c=appear(.35);
    const matchup=p.mode==="lineup"?p.home:p.home+"  —  "+p.away;
    text(matchup,W/2,cy+125,wide?34:32,{alpha:c,weight:700});
    if(p.date)text(p.date,W/2,cy+174,22,{alpha:c,fill:pal.muted,weight:500});
  } else if(sc.id==="main") {
    const a=appear();
    const titleY=top+(wide?34:tall?120:58);
    text(p.mode==="result"?w.result:p.mode==="lineup"?p.home.toUpperCase():w.fixture,W/2,titleY,wide?44:tall?64:48,{alpha:a,weight:900,italic:true,fill:accent(p,p.homeColor)});
    const y=cy+(wide?0:tall?-35:-24);
    teams(y,{result:p.mode==="result"});
    const below=y+(wide?76:tall?104:82)+(wide?145:tall?185:145);
    const b=appear(.85);
    if(p.mode==="result") {
      text(resultHeadline(p),W/2,Math.min(below,bottom-50),wide?30:32,{alpha:b,fill:accent(p, outcomeAccentSide(p)==="away"?p.awayColor:p.homeColor)});
      if(p.detail)text(p.detail,W/2,Math.min(below+44,bottom-8),24,{alpha:b,weight:600,fill:pal.fg});
      else if(meta)text(meta,W/2,Math.min(below+44,bottom-8),22,{alpha:b,weight:500,fill:pal.muted});
    } else {
      if(p.date)text(p.date,W/2,Math.min(below,bottom-50),wide?34:36,{alpha:b,weight:800});
      if(p.venue)text(p.venue,W/2,Math.min(below+44,bottom-8),24,{alpha:b,weight:500,fill:pal.muted});
    }
  } else if(sc.id==="events") {
    const a=appear();
    text(w.events,W/2,top+(wide?40:tall?110:62),wide?46:tall?54:46,{alpha:a,weight:900,italic:true});
    const evs=p.events.slice(sc.page*4,sc.page*4+4);
    const areaTop=top+(wide?78:tall?175:108);
    const areaBottom=bottom-(wide?12:30);
    const gap=wide?10:14;
    const rh=Math.min(tall?150:wide?104:108,(areaBottom-areaTop-gap*(evs.length-1))/Math.max(1,evs.length));
    const total=rh*evs.length+gap*(evs.length-1);
    const yy=areaTop+(areaBottom-areaTop-total)/2;
    const x0=wide?W*.13:40, rw=W-2*x0;
    evs.forEach((e,i)=>{
      const al=appear(.12+i*.18);
      const y=yy+i*(rh+gap), dx=(1-al)*(e.side==="away"?90:-90);
      const c=e.side==="home"?p.homeColor:e.side==="away"?p.awayColor:pal.muted;
      rect(x0+dx,y,rw,rh,pal.panel,{r:10,alpha:al});
      rect(x0+dx,y,7,rh,c,{r:3,alpha:al});
      const tw=wide?110:92;
      text(e.time||"—",x0+dx+20+tw/2,y+rh/2+10,wide?32:34,{fill:c===pal.muted?pal.muted:accent(p,c),alpha:al,maxWidth:tw,weight:900});
      const team=e.side==="home"?p.home:e.side==="away"?p.away:"";
      const tx=x0+dx+tw+40;
      text(e.text,tx,y+rh/2+(team?-2:10),wide?28:29,{align:"left",alpha:al,weight:700,maxWidth:rw-tw-62});
      if(team)text(team,tx,y+rh/2+27,18,{align:"left",alpha:al,weight:500,fill:pal.muted,maxWidth:rw-tw-62});
    });
  } else if(sc.id==="lineup") {
    const a=appear();
    badge("home",W/2,top+(wide?28:tall?65:36),wide?27:tall?46:32,a);
    text(p.home.toUpperCase(),W/2,top+(wide?91:tall?165:111),wide?36:40,{alpha:a,weight:900});
    const list=p.players;
    const cols=tall&&list.length<=8?1:2;
    const rows=Math.ceil(list.length/cols);
    const y0=top+(wide?116:tall?205:140);
    const avail=bottom-y0-5;
    const rh=Math.min(tall?100:78,avail/Math.max(rows,1));
    const gap=14, outer=wide?W*.1:38;
    const colW=(W-outer*2-gap*(cols-1))/cols;
    list.forEach((player,i)=>{
      // Oszloponként fentről lefelé.
      const col=Math.floor(i/rows), row=i%rows;
      const al=appear(.1+i*.07);
      const x=outer+col*(colW+gap)+(1-al)*50, y=y0+row*rh;
      rect(x,y,colW,rh-7,pal.panel,{r:7,alpha:al});
      const m=player.match(/^#?(\d{1,3})[.\s]+(.+)$/);
      const num=m?m[1]:String(i+1), name=m?m[2]:player;
      const fs=Math.min(tall?32:27,rh*.43);
      text(num,x+32,y+(rh-7)/2+fs*.35,fs,{fill:accent(p,p.homeColor),alpha:al,weight:900,maxWidth:48});
      text(name,x+62,y+(rh-7)/2+fs*.35,fs,{align:"left",alpha:al,weight:700,maxWidth:colW-76});
    });
  } else if(sc.id==="outro") {
    const a=appear();
    if(p.mode==="result" && (p.homeScore!==p.awayScore)) {
      // Meghatározott konfetti, minden exportban azonos.
      for(let i=0;i<38;i++){
        const seed=(i*47.31)%1;
        const x=((i*137.5)%W);
        const y=safeTop+45+((i*89.7 + sc.local*(100+seed*130))%(H-safeTop-safeBottom-100));
        rect(x,y,6+(i%4)*2,10+(i%3)*3,i%3===0?p.awayColor:i%3===1?p.homeColor:pal.fg,{alpha:.32*a,rotate:(i*31+sc.local*90)%360});
      }
    }
    const bsize=wide?58:tall?82:62;
    const ob=wide?205:tall?190:175;
    const orb=wide?52:tall?62:50;
    badge("home",W/2-(p.mode==="result"?ob:0),cy-(wide?100:150),p.mode==="result"?orb:bsize,a);
    if(p.mode==="result"){
      badge("away",W/2+ob,cy-(wide?100:150),orb,a);
      text(String(p.homeScore)+"–"+String(p.awayScore),W/2,cy-(wide?100:150)+26,tall?88:80,{alpha:a,maxWidth:2*ob-2*orb-36,weight:900});
    }
    const head=p.mode==="fixture"?w.see:p.mode==="lineup"?w.lineup:resultHeadline(p).toUpperCase();
    text(head,W/2,cy+(tall?35:15),wide?54:tall?58:48,{alpha:appear(.12),weight:900,italic:true});
    const b=appear(.25);
    const sub=p.mode==="lineup"?p.home:(p.mode==="fixture"?p.home+"  —  "+p.away:meta);
    text(sub,W/2,cy+(tall?95:68),24,{alpha:b,weight:600,fill:pal.muted});
    if(p.mode==="fixture"&&meta)text(meta,W/2,cy+(tall?145:110),25,{alpha:b,weight:700});
    const c=appear(.4);
    if(p.handle)pill(p.handle,W/2,cy+(tall?225:175),p.homeColor,contrast(p.homeColor),c,21);
    if(p.sponsor)text(w.support+" · "+p.sponsor,W/2,bottom-8,18,{alpha:c,weight:600,fill:pal.muted,spacing:1});
  }

  // Simított jelenetváltás csak a tartalmon; a háttér folyamatos marad.
  const exit = sc.index < timeline(p).length-1 ? clamp((sc.end-time)/.22) : 1;
  if(time<p.duration && exit<1) {
    for(let i=start;i<items.length;i++)items[i].alpha=(items[i].alpha??1)*exit;
  }
  const footY=H-safeBottom;
  if(p.watermark) {
    text("MADE WITH MATCHREEL",W/2,footY,13,{fill:pal.muted,weight:700,spacing:2});
  } else if(p.handle) {
    text(p.handle,W/2,footY,15,{fill:pal.muted,weight:700});
  }
  const prog=clamp(time/p.duration);
  rect(0,H-5,W*prog,5,p.homeColor);
  return {width:W,height:H,items,scene:sc};
}

function outcomeAccentSide(p){return p.awayScore>p.homeScore?"away":"home";}

function fitted(g,it) {
  let size=it.size;
  const set=s=>{g.font=(it.italic?"italic ":"")+it.weight+" "+s+"px "+FONT;};
  set(size);
  let width=g.measureText(it.text).width+(it.spacing||0)*Math.max(0,Array.from(it.text).length-1);
  if(it.maxWidth&&width>it.maxWidth){
    size=Math.max(8,size*it.maxWidth/width);
    set(size);
  }
  return size;
}

function roundRect(g,x,y,w,h,r) {
  r=Math.min(r||0,Math.abs(w)/2,Math.abs(h)/2);
  g.beginPath();
  if(!r){g.rect(x,y,w,h);return;}
  g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);
  g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);
  g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();
}

export function renderFrame(g,p,time,images={}) {
  const scene=buildScene(p,time);
  const c=g.canvas;
  g.save();
  g.setTransform(c.width/scene.width,0,0,c.height/scene.height,0,0);
  g.clearRect(0,0,scene.width,scene.height);
  for(const it of scene.items){
    g.save();
    g.globalAlpha=it.alpha??1;
    if(it.type==="background"){
      const gr=g.createLinearGradient(0,0,scene.width,scene.height);
      gr.addColorStop(0,it.fill);gr.addColorStop(1,it.fill2);
      g.fillStyle=gr;g.fillRect(0,0,scene.width,scene.height);
    } else if(it.type==="rect"){
      if(it.rotate){g.translate(it.x+it.w/2,it.y+it.h/2);g.rotate(it.rotate*Math.PI/180);g.translate(-it.x-it.w/2,-it.y-it.h/2);}
      roundRect(g,it.x,it.y,it.w,it.h,it.r);
      if(it.fill&&it.fill!=="none"){g.fillStyle=it.fill;g.fill();}
    } else if(it.type==="circle"){
      g.beginPath();g.arc(it.x,it.y,it.r,0,Math.PI*2);
      if(it.fill&&it.fill!=="none"){g.fillStyle=it.fill;g.fill();}
      if(it.stroke){g.strokeStyle=it.stroke;g.lineWidth=it.sw||1;g.stroke();}
    } else if(it.type==="path"){
      if(it.transform){const t=it.transform;g.translate(t.x,t.y);g.scale(t.sx,t.sy);}
      const pp=new Path2D(it.d);
      if(it.fill&&it.fill!=="none"){g.fillStyle=it.fill;g.fill(pp);}
      if(it.stroke){g.strokeStyle=it.stroke;g.lineWidth=(it.sw||1)/(it.transform?it.transform.sx:1);g.stroke(pp);}
    } else if(it.type==="text"){
      fitted(g,it);
      g.fillStyle=it.fill;g.textAlign=it.align;g.textBaseline="alphabetic";
      if("letterSpacing" in g)g.letterSpacing=(it.spacing||0)+"px";
      g.fillText(it.text,it.x,it.y);
    } else if(it.type==="image"){
      const im=images[it.key];
      if(im){
        const iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height;
        if(it.cover){
          const s=Math.max(it.w/iw,it.h/ih)*(it.zoom||1);
          const dw=iw*s,dh=ih*s;
          g.drawImage(im,it.x+(it.w-dw)/2,it.y+(it.h-dh)/2,dw,dh);
        }else{
          const s=Math.min(it.w/iw,it.h/ih);
          const dw=iw*s,dh=ih*s;
          g.drawImage(im,it.x+(it.w-dw)/2,it.y+(it.h-dh)/2,dw,dh);
        }
      }
    }
    g.restore();
  }
  g.restore();
  return scene;
}

const n=v=>Number(v).toFixed(2).replace(/\.?0+$/,"");

function svgItem(it,p,images={}) {
  const alpha=it.alpha===undefined?"":' opacity="'+n(it.alpha)+'"';
  if(it.type==="background")return '<rect width="'+it.w+'" height="'+it.h+'" fill="url(#mr-bg)"/>';
  if(it.type==="rect"){
    const tr=it.rotate?' transform="rotate('+n(it.rotate)+' '+n(it.x+it.w/2)+' '+n(it.y+it.h/2)+')"':'';
    return '<rect x="'+n(it.x)+'" y="'+n(it.y)+'" width="'+n(Math.max(0,it.w))+'" height="'+n(it.h)+'" rx="'+n(it.r||0)+'" fill="'+it.fill+'"'+alpha+tr+'/>';
  }
  if(it.type==="circle")return '<circle cx="'+n(it.x)+'" cy="'+n(it.y)+'" r="'+n(it.r)+'" fill="'+it.fill+'"'+(it.stroke?' stroke="'+it.stroke+'" stroke-width="'+n(it.sw||1)+'"':'')+alpha+'/>';
  if(it.type==="path"){
    const t=it.transform;
    const tr=t?' transform="translate('+n(t.x)+' '+n(t.y)+') scale('+t.sx.toFixed(4)+' '+t.sy.toFixed(4)+')"':'';
    return '<path d="'+it.d+'" fill="'+(it.fill||"none")+'"'+(it.stroke?' stroke="'+it.stroke+'" stroke-width="'+n((it.sw||1)/(t?t.sx:1))+'"':'')+alpha+tr+'/>';
  }
  if(it.type==="text"){
    const anchor=it.align==="left"?"start":it.align==="right"?"end":"middle";
    // Szöveghossz korlátozása: csak a valószínűleg túl hosszú szövegekhez.
    const estimate=Array.from(it.text).reduce((a,ch)=>a+(/[MWŐŰÖÜ@mw]/.test(ch)?.88:/[ilI1 .,:!'’|]/.test(ch)?.32:/[a-z]/.test(ch)?.55:.7),0)*it.size+(it.spacing||0)*Array.from(it.text).length;
    const fit=it.maxWidth&&estimate>it.maxWidth?' textLength="'+n(it.maxWidth)+'" lengthAdjust="spacingAndGlyphs"':'';
    return '<text x="'+n(it.x)+'" y="'+n(it.y)+'" font-family="'+FONT+'" font-size="'+n(it.size)+'" font-weight="'+it.weight+'"'+(it.italic?' font-style="italic"':'')+(it.spacing?' letter-spacing="'+n(it.spacing)+'"':'')+' text-anchor="'+anchor+'" fill="'+it.fill+'"'+alpha+fit+'>'+esc(it.text)+'</text>';
  }
  if(it.type==="image"){
    if(!p[it.key])return "";
    const im=images[it.key];
    const iw=im&&(im.naturalWidth||im.width), ih=im&&(im.naturalHeight||im.height);
    if(!iw||!ih)return '<image x="'+n(it.x)+'" y="'+n(it.y)+'" width="'+n(it.w)+'" height="'+n(it.h)+'" href="'+esc(p[it.key])+'" preserveAspectRatio="'+(it.cover?"xMidYMid slice":"xMidYMid meet")+'"'+alpha+'/>';
    return '<svg x="'+n(it.x)+'" y="'+n(it.y)+'" width="'+n(it.w)+'" height="'+n(it.h)+'" viewBox="0 0 '+iw+' '+ih+'" preserveAspectRatio="'+(it.cover?"xMidYMid slice":"xMidYMid meet")+'" overflow="hidden"'+alpha+'><use href="#mr-'+it.key+'"/></svg>';
  }
  return "";
}

/** Ismétlődő, önálló animált SVG: jelenetenként megjelenő vektoros képkockák. */
export function toAnimatedSVG(p,images={}) {
  const {width:W,height:H}=logicalSize(p.aspect);
  const pal=PALETTES[p.theme]||PALETTES.stadium;
  const tl=timeline(p);
  const groups=[];
  // Jelenetenként több kulcskép, köztük diszkrét váltással.
  const frames=[];
  for(const s of tl){
    const count=10;
    for(let i=0;i<count;i++){
      const t=s.start+(s.duration-.24)*i/(count-1);
      frames.push({t,end:i===count-1?s.end:s.start+(s.duration-.24)*(i+1)/(count-1)});
    }
  }
  frames.forEach((f,i)=>{
    const scene=buildScene(p,f.t);
    const body=scene.items.map(it=>svgItem(it,p,images)).join("");
    const a=f.t/p.duration, b=Math.min(1,f.end/p.duration);
    let keys=[0], vals=[i===0?"visible":"hidden"];
    if(i>0){keys.push(a);vals.push("visible");}
    if(i<frames.length-1){keys.push(b);vals.push("hidden");}
    groups.push('<g visibility="hidden">'+body+'<animate attributeName="visibility" calcMode="discrete" dur="'+p.duration+'s" repeatCount="indefinite" keyTimes="'+keys.map(k=>k.toFixed(5)).join(";")+'" values="'+vals.join(";")+'"/></g>');
  });
  const embedded=["homeLogo","awayLogo","photo"].filter(k=>p[k]&&images[k]).map(k=>'<image id="mr-'+k+'" width="'+(images[k].naturalWidth||images[k].width)+'" height="'+(images[k].naturalHeight||images[k].height)+'" href="'+esc(p[k])+'"/>').join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>'+esc(p.home+" — "+p.away)+'</title><defs><linearGradient id="mr-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+pal.bg+'"/><stop offset="1" stop-color="'+pal.bg2+'"/></linearGradient>'+embedded+'</defs>'+groups.join("")+'</svg>';
}

/** Állókép SVG a sportági oldalak előnézetéhez. */
export function toSVG(p,time) {
  const {width:W,height:H}=logicalSize(p.aspect);
  const pal=PALETTES[p.theme]||PALETTES.stadium;
  const body=buildScene(p,time).items.map(it=>svgItem(it,p)).join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img"><title>'+esc(p.home+" — "+p.away)+'</title><defs><linearGradient id="mr-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+pal.bg+'"/><stop offset="1" stop-color="'+pal.bg2+'"/></linearGradient></defs>'+body+'</svg>'+"\n";
}
