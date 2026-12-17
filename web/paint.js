"use strict";

function createPainter(ctx) {
  let width, height;
  function load(name) {
    const pic=new Image(); pic.src="assets/"+name; return pic;
  }
  const robot=load("robot.png"), guard=load("guard.png"), foundry=load("foundry.webp");
  const weaponFire=load("weapon-fire.png");
  const guardDown=load("guard-fall.png");
  const scenery=Object.fromEntries(CHAPTERS.map(l=>[l.id,[load(l.id+"-sky.webp"),load(l.id+"-mid.webp")]]));
  const steamPuffs=[0,1,2].map(makeSteamPuff);
  const warningTime=.39;
  const ink="#17192b", white="#fff2ce";
  const ok=img=>img.complete&&img.naturalWidth>0;
  function box(x,y,w,h,color) {
    if(w<=0||h<=0) return;
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  }
  function poly(color,points) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));
    ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function text(str,x,y,color,size=9) {
    ctx.fillStyle=color; ctx.font="bold "+size+"px monospace"; ctx.fillText(str,Math.round(x),Math.round(y));
  }
  function tile(img,speed,vertical,cam,opacity=1) {
    if(!ok(img)) return;
    const left=Math.floor(cam.x*speed)%576;
    const top=Math.floor(-22-cam.y*vertical);
    ctx.globalAlpha=opacity;
    for(let x=-left;x<width;x+=576) ctx.drawImage(img,x,top,576,Math.max(352,height-top));
    ctx.globalAlpha=1;
  }
  function atmosphere(s) {
    const L=s.level,c=s.camera;
    const depth={x:c.x,y:c.y/Math.max(1,L.height-height)*238};
    box(0,0,width,height,L.horizon);
    tile(scenery[L.id][0],.13,.11,depth);
    if (L.id==="foundry") tile(foundry,.28,.18,depth,.43);
    tile(scenery[L.id][1],.39,.23,depth,L.id==="foundry"?.72:.90);
    const fog=ctx.createLinearGradient(0,0,0,height);
    fog.addColorStop(0,"#120f2b16");fog.addColorStop(.65,"#25214020");fog.addColorStop(1,L.horizon+"80");
    ctx.fillStyle=fog;ctx.fillRect(0,0,width,height);
    if(L.theme==="storm") {
      const angle=(s.t+.37)%7;
      if(angle<.13) {
        const x=350-c.x*.08;
        poly("#b8e6ff5c",[[x,0],[x-10,57],[x+4,53],[x-9,98],[x+19,43],[x+6,47],[x+22,0]]);
      }
    }
    for(let i=0;i<34;i++) {
      const x=((i*73+s.t*(i%7+4)-c.x*.43)%width+width)%width;
      const y=((i*37-s.t*(i%5+2)-c.y*.54)%height+height)%height;
      box(x,y,i%5?1:2,i%3?1:2,i%4?L.color+"6a":L.glow+"b1");
    }
  }
  function backSupports(s) {
    const L=s.level,[shadow,body,edge]=L.colors;
    const left=Math.floor(s.camera.x/122)*122-35;
    for(let x=left;x<s.camera.x+width+140;x+=122) {
      box(x,18,7,L.height-34,shadow+"98");
      box(x+3,18,2,L.height-34,edge+"60");
      for(let y=36+Math.max(0,Math.floor((s.camera.y-65)/69))*69;y<Math.min(L.height-10,s.camera.y+height+30);y+=69) {
        poly(body+"7c",[[x+7,y],[x+28,y+26],[x+28,y+31],[x+7,y+6]]);
        box(x-3,y+11,16,6,shadow+"da");
        box(x-2,y+11,13,1,edge+"8d");
      }
    }
    const bottom=L.voidY;
    box(0,bottom+4,L.width,65,shadow);
    for(let x=Math.floor(s.camera.x/9)*9;x<s.camera.x+width+9;x+=9) {
      const crest=Math.sin(x*.09+s.t*6)>0?3:0;
      box(x,bottom+3+crest,9,3,L.glow);
      box(x+1,bottom+7+crest,5,1,L.color);
      box(x,bottom+10+crest,9,8,L.horizon);
    }
  }
  function visible(s,x,w,y=null,h=0) {
    return x+w>s.camera.x-32&&x<s.camera.x+width+32&&
      (y===null||(y+h>s.camera.y-42&&y<s.camera.y+height+38));
  }
  function roomDetails(s) {
    const L=s.level,[shadow,body,edge]=L.colors;
    const left=Math.floor(s.camera.x/210)*210-15;
    for(const storey of L.storeys) {
      const y=storey-111;
      if(y+140<s.camera.y || y>s.camera.y+height) continue;
      for(let x=left;x<s.camera.x+width+30;x+=210) {
        box(x,y+12,167,6,shadow+"cc");
        box(x,y+12,167,1,edge+"a0");
        box(x+16,y+10,5,10,edge+"80");
        box(x+142,y+10,5,10,edge+"80");
        box(x+28,y+38,44,43,shadow+"91");
        box(x+33,y+38,31,2,edge+"83");
        if(L.theme==="water"||L.theme==="garden") {
          box(x+34,y+43,28,30,body+"ae");
          const fill=Math.sin(s.t*2+x*.008)>0?12:14;
          box(x+36,y+69-fill,24,fill,L.glow+"4b");
          box(x+37,y+69-fill,22,1,L.color+"c0");
          box(x+39,y+47,2,19,edge+"a6");
        } else {
          for(let vent=0;vent<5;vent++) box(x+36,y+44+vent*5,24,2,edge+"51");
          box(x+58,y+72,4,2,L.glow+"a8");
        }
        box(x+102,y+32,16,3,L.glow+"36");
        box(x+105,y+32,10,1,L.color+"d1");
        poly(L.glow+"1d",[[x+103,y+34],[x+116,y+34],[x+132,y+73],[x+90,y+73]]);
      }
    }
  }
  function deck(s,x,y,w,mover=false) {
    const L=s.level,[shadow,body,edge,top]=L.colors;
    if(!visible(s,x,w,y,33)) return;
    // Platform top, bevel, working face, and cast shadow read as separate planes.
    poly(shadow+"b8",[[x+8,y+18],[x+w+10,y+18],[x+w+20,y+30],[x+14,y+30]]);
    poly(top,[[x,y],[x+w,y],[x+w+7,y+7],[x+7,y+7]]);
    poly(shadow,[[x+w,y],[x+w+7,y+7],[x+w+7,y+20],[x+w,y+13]]);
    box(x,y,w,15,body);
    box(x,y,w,2,top);box(x,y+2,w,3,edge);box(x,y+14,w,5,shadow);
    box(x,y+18,w,1,ink);
    for(let i=x+4+Math.max(0,Math.floor((s.camera.x-x-45)/22))*22;i<Math.min(x+w-7,s.camera.x+width+27);i+=22) {
      box(i,y+6,Math.min(18,x+w-i-2),6,shadow);
      box(i+2,y+7,3,2,edge);
      box(i+7,y+9,Math.min(7,x+w-i-8),1,L.color+"9c");
    }
    const key=mover?L.glow:L.color;
    for(const end of [x,x+w-12]) {
      box(end,y+3,12,4,shadow);
      for(let j=0;j<3;j++) box(end+j*4,y+3+j%2,2,3,key);
    }
    if (mover) {
      box(x+5,y+19,w-10,3,key+"64");
      box(x+w/2-6,y+19,12,2,key);
    }
    if(L.theme==="garden"&&!mover) {
      for(let at=x+22;at<x+w-14;at+=45) {
        const drop=4+Math.floor(at%7);
        box(at,y+16,3,drop,"#4eaa7a");
        box(at-3,y+17,8,2,"#89db87");
        box(at+1,y+16+drop,2,2,"#bfdc95");
      }
    }
  }
  function caseArt([x,y,w,h]) {
    poly("#4a2b28",[[x+w,y],[x+w+4,y-3],[x+w+4,y+h-3],[x+w,y+h]]);
    poly("#bd8454",[[x,y],[x+4,y-3],[x+w+4,y-3],[x+w,y]]);
    box(x+5,y-2,w-4,1,"#e8b779");
    box(x,y,w,h,"#492d2d");
    box(x+2,y+2,w-4,h-4,"#9e633a");
    for(let row=4;row<h-2;row+=4) {
      box(x+2,y+row,w-4,1,"#6b422e");
      box(x+4+(x+row)%7,y+row+1,5,1,"#bb7e4c");
      box(x+w+1,y+row-1,2,1,"#72503a");
    }
    poly("#74452e",[[x+3,y+2],[x+7,y+2],[x+w-2,y+h-4],[x+w-2,y+h-2],[x+w-6,y+h-2]]);
    poly("#d39961",[[x+w-7,y+2],[x+w-3,y+2],[x+7,y+h-2],[x+3,y+h-2]]);
    box(x+1,y+1,w-2,2,"#cb8f56");
    box(x+1,y+h-3,w-2,2,"#a26a42");
    box(x+1,y+3,2,h-6,"#b87949");
    box(x+w-3,y+3,2,h-6,"#814e34");
    for(const peg of [x+2,x+w-3]) {
      box(peg,y+2,1,1,"#ffe0a7");
      box(peg,y+h-3,1,1,"#edbd85");
    }
  }
  function plant(L,x,y,flip) {
    if(L.theme!=="garden") return;
    box(x,y-8,2,8,"#5bd8a2");
    poly("#b7faa7",[[x,y-7],[x+5*flip,y-15],[x+10*flip,y-14],[x+5*flip,y-9]]);
    box(x+4*flip,y-13,3,2,"#ffd1df");
  }
  function tracks(s) {
    const L=s.level,[shadow,body,edge]=L.colors;
    for(const m of s.movers) {
      if(!visible(s,Math.min(m.x0,m.toX??m.x0),Math.abs(m.x0-(m.toX??m.x0))+m.w,Math.min(m.y0,m.toY)-30,Math.abs(m.y0-m.toY)+48)) continue;
      if(Math.abs(m.y0-m.toY)<12) {
        box(Math.min(m.x0,m.toX??m.x0),m.y0+13,Math.abs((m.toX??m.x0)-m.x0)+m.w,4,edge+"93");
        continue;
      }
      const top=Math.min(m.toY,m.y0)-28,height2=Math.abs(m.y0-m.toY)+42;
      for(const x of [m.x0+3,m.x0+m.w-7]) {
        box(x,top,6,height2,shadow);box(x+2,top,2,height2,edge);
        for(let y=top;y<top+height2;y+=16) box(x-2,y,9,2,body);
      }
      box(m.x0+11,top+8,m.w-22,11,shadow);
      text(t("lift"),m.x0+15,top+16,L.color,8);
    }
  }
  function makeSteamPuff(variant) {
    const sprite=document.createElement("canvas");
    sprite.width=24;
    sprite.height=18;
    const paint=sprite.getContext("2d"), pixels=paint.createImageData(24,18);
    const lobes=[[5+variant,10,5],[9,6+variant%2,5],[13,7,6],[18+variant,10,4],[12,12,5]];
    for(let y=0;y<18;y++) for(let x=0;x<24;x++) {
      const edge=Math.min(...lobes.map(([cx,cy,r])=>Math.hypot(x-cx,(y-cy)*1.08)-r));
      if(edge>=1) continue;
      const i=(y*24+x)*4;
      const shade=Math.max(0,Math.min(1,(12-y)*.09-edge*.16));
      pixels.data[i]=129+121*shade;
      pixels.data[i+1]=175+80*shade;
      pixels.data[i+2]=219+36*shade;
      pixels.data[i+3]=Math.min(232,Math.round((1-edge)*1.9)*28);
    }
    paint.putImageData(pixels,0,0);
    return sprite;
  }
  function drawPuff(i,x,y,w,alpha,shape=.75) {
    const h=w*shape;
    ctx.globalAlpha=alpha;
    ctx.drawImage(steamPuffs[i%steamPuffs.length],Math.round(x-w/2),Math.round(y-h/2),Math.round(w),Math.round(h));
    ctx.globalAlpha=1;
  }
  function warningSign(x,y,t,kind) {
    const lift=Math.sin(t*13)>0?1:0;
    y-=lift;
    poly("#37233e",[[x,y-7],[x+8,y+1],[x,y+9],[x-8,y+1]]);
    poly("#ffd08b",[[x,y-5],[x+6,y+1],[x,y+7],[x-6,y+1]]);
    if(kind==="arc") {
      poly("#57314c",[[x+1,y-3],[x-3,y+1],[x,y+1],[x-1,y+5],[x+3,y],[x,y]]);
    } else if(kind==="fire") {
      poly("#663942",[[x,y-3],[x+1,y],[x+3,y+1],[x+2,y+4],
        [x-1,y+5],[x-3,y+2],[x-2,y-1],[x-1,y+1]]);
      box(x,y+2,1,2,"#ffdf9c");
    } else {
      for(const col of [-2,1]) {
        box(x+col,y-2,1,2,"#663942");
        box(x+col+1,y,1,2,"#663942");
        box(x+col,y+2,1,2,"#663942");
      }
    }
  }
  function hazardGrille(x,y,w,lit) {
    box(x-2,y-3,w+4,6,"#151c33");
    box(x-1,y,w+2,2,lit?"#ffb86b":"#806b77");
    for(let at=x;at<x+w-1;at+=5) box(at,y,2,2,"#443348");
  }
  function steamVent(x,y,w,age,tail,time) {
    const active=age>0, warning=!active&&age>-warningTime, center=x+w/2;
    const h=trapHeight("steam");
    if(active) {
      const pressure=.5+.5*Math.sin(age*17+x*.06);
      const bend=Math.sin(age*12+x*.08)*w*.18;
      const jetTop=y-h;
      box(x-4,y-5,w+8,8,"#93e8f92b");
      poly("#80bbef57",[[center-3,y],[x+1,y-16],[center-w*.31+bend,jetTop],
        [center+w*.31+bend,jetTop],[x+w-1,y-17],[center+4,y]]);
      const puffs=8;
      for(let i=0;i<puffs;i++) {
        const f=(age*2.25+i/puffs)%1;
        const drift=Math.sin(i*2.4+age*8)*(1+f*w*.26);
        const radius=w*(.38+f*(1+.28*pressure));
        drawPuff(i,center+bend*f+drift,y-3-f*h,radius,.91-f*.45,1.36-f*.72);
      }
      for(const side of [-1,1]) {
        const curl=(age*1.7+(side+1)*.24)%1;
        drawPuff(side+1,center+side*(w*.36+curl*w*.42)+bend,y-22-curl*13,11+curl*13,(1-curl)*.33);
      }
      poly("#dafcffe0",[[center-2,y],[center-4,y-11],[center-2+bend*.5,y-25+pressure*4],
        [center+2+bend*.6,y-27+pressure*5],[center+4,y-11],[center+2,y]]);
      box(center-1,y-13+pressure*3,2,12-pressure*3,"#f8ffed");
      for(let i=0;i<5;i++) {
        const f=(age*3.3+i*.213)%1;
        const px=center+Math.sin(i*3.5+age*9)*(2+f*w*.33);
        box(px,y-4-f*h,1,f<.4?4:2,f<.49?"#f0ffffcb":"#c4e7ff84");
      }
    } else if(warning) {
      const heat=1+age/warningTime;
      for(let i=0;i<3;i++) {
        const f=(heat*1.3+i*.36)%1;
        drawPuff(i,center+Math.sin(i*4+time*9)*3,y-5-f*7,7+f*8,.55-f*.26);
      }
    } else if(tail<.26) {
      const fade=1-tail/.26;
      for(let i=0;i<3;i++) drawPuff(i,center+(i-1)*(3+tail*12),y-17-i*4-tail*23,13+i*3,fade*.32);
    }
    hazardGrille(x,y,w,active||warning);
    box(x-1,y-6,w+2,5,"#4e5273");
    box(x,y-7,w,1,active?"#d6faff":"#9fabba");
    box(x-1,y-6,2,4,"#bf846e");box(x+w-1,y-6,2,4,"#bf846e");
    for(let at=x+3;at<x+w-2;at+=3) box(at,y-5,1,3,"#141e35");
    box(center-2,y-2,4,1,active?"#eefff1":warning?"#ffd28a":"#8a99b1");
    if(warning) warningSign(center,y-22,time,"steam");
  }
  function arcPath(points,minor=false) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));
    ctx.lineJoin="bevel";
    ctx.lineWidth=minor?5:10;
    ctx.strokeStyle=minor?"#8a58fb54":"#6269ff58";
    ctx.stroke();
    ctx.lineWidth=minor?2:4;
    ctx.strokeStyle=minor?"#bfa2ffc8":"#41d4ffef";
    ctx.stroke();
    ctx.lineWidth=minor?1:1.6;
    ctx.strokeStyle=minor?"#e4ddff":"#f1ffff";
    ctx.stroke();
  }
  function electricCoil(x,y,w,age,tail,time) {
    const active=age>0, warning=!active&&age>-warningTime, center=x+w/2;
    const h=trapHeight("arc"), wave=Math.floor(age*14)+x*.31;
    hazardGrille(x,y,w,active||warning);
    for(const post of [x+1,x+w-5]) {
      box(post,y-10,4,9,"#3d446d");
      box(post-1,y-8,6,2,"#7c76ab");
      box(post-1,y-5,6,1,"#8f83ac");
      box(post-1,y-11,6,2,active?"#c2ffff":warning?"#ffd384":"#9b9dc0");
    }
    if(active) {
      const flick=Math.sin(wave*2.17), ret=Math.cos(wave*3.1);
      const left=x+2,right=x+w-2,peak=center+flick*w*.22;
      const first=[right-1,y-16+ret*2], second=[left+2,y-29+flick*3];
      poly("#6c69ff35",[[x,y],[x+2,y-h*.72],[peak,y-h],[right,y-h*.68],[x+w,y]]);
      box(x-4,y+1,w+8,3,"#786aff56");
      box(x-1,y+1,w+2,1,"#86ebff9e");
      arcPath([[left+1,y-9],first,[center+ret*3,y-22],second,[right-2,y-37], [peak,y-h]]);
      arcPath([[right-1,y-11],[center+ret*3,y-20],[right+1,y-24],[center+3,y-32-ret]],true);
      arcPath([second,[x+1,y-36+ret*2],[center-2,y-43]],true);
      arcPath([[left+1,y-10],[center-3,y-14+flick*2],[center+1,y-8],[right-1,y-10]],true);
      for(let i=0;i<9;i++) {
        const f=(age*(1.7+i%3*.18)+i*.131)%1;
        const jump=Math.sin(i*2.39+wave*.16)*(w*.18+f*w*.4);
        const sx=center+jump;
        const sy=y-10-i%4*7-f*17+f*f*12;
        box(sx,sy,i%3?1:2,f<.32?3:1,f<.5?"#dcffff":"#ad92ffd0");
        if(i%3===0&&f<.55) box(sx-1,sy+1,3,1,"#bda7ffd3");
      }
    } else if(warning) {
      if(Math.sin(time*15+x)>.1) arcPath([[x+3,y-10],[center-2,y-13],[center+2,y-8],[x+w-3,y-10]],true);
      warningSign(center,y-24,time,"arc");
    } else if(tail<.14) {
      ctx.globalAlpha=(1-tail/.14)*.7;
      box(x+2-tail*11,y-12+tail*27,1,2,"#9edcff");
      box(x+w-3+tail*16,y-9-tail*9,2,1,"#bcacff");
      box(center+tail*23,y-15+tail*37,1,1,"#b5efff");
      ctx.globalAlpha=1;
    }
  }
  function flameTongue(x,y,w,h,lean,color) {
    poly(color,[[x-w,y],[x-w,y-h*.24],[x-w*.69+lean*.3,y-h*.52],
      [x-w*.21+lean*.67,y-h*.71],[x+lean,y-h],[x+w*.29+lean*.66,y-h*.79],
      [x+w*.25+lean*.44,y-h*.58],[x+w*.83+lean*.24,y-h*.35],[x+w,y-h*.12],[x+w,y]]);
  }
  function fireVent(x,y,w,age,tail,time) {
    const active=age>0, warning=!active&&age>-warningTime;
    const center=x+w/2, base=y-4, reach=trapHeight("fire")-4;
    const beat=age*20+x*.08;
    const bend=Math.sin(beat)*w*.22;
    const flutter=Math.sin(beat*1.6+.9);
    if(active) {
      const surge=reach*(.9+.1*Math.cos(beat));
      poly("#fa4b383b",[[x-6,y],[x-2,y-15],[center+bend,y-33],[x+w+2,y-15],[x+w+6,y]]);
      box(x-6,y+1,w+12,3,"#ea693a55");
      box(x-2,y+1,w+4,1,"#ffab5eaa");
      flameTongue(center,base,w*.51,surge,bend,"#ef4939");
      flameTongue(center-w*.25,base,w*.28,17+flutter*4,-bend*.57-w*.12,"#ff7535");
      flameTongue(center+w*.28,base,w*.26,16-flutter*4,bend*.52+w*.11,"#ff9d42");
      flameTongue(center,base,w*.35,surge*.88,bend*.72,"#ffc14b");
      flameTongue(center+bend*.18,base,w*.22,surge*.62,-bend*.46,"#fff099");
      box(center-2,base-5,4,5,"#fff6c5");
      for(let i=0;i<7;i++) {
        const f=(age*(2.4+i%3*.25)+i*.149)%1;
        const emberX=center+bend*f+Math.sin(i*3.17+age*5)*(w*.15+f*w*.45);
        const emberY=base-9-f*29;
        box(emberX,emberY,i%3?1:2,f<.44?3:1,f<.4?"#ffe391":"#fc7340bd");
      }
    } else if(warning) {
      const preheat=1+age/warningTime;
      flameTongue(center,base,w*.18,4+preheat*5,bend*.25,"#ff963f");
      flameTongue(center,base,w*.08,3+preheat*2,bend*.1,"#ffe58b");
      warningSign(center,y-24,time,"fire");
    } else if(tail<.23) {
      ctx.globalAlpha=(1-tail/.23)*.7;
      for(let i=0;i<5;i++) {
        const spread=(i-2)*(2+tail*12);
        box(center+spread,base-7-i%3*5-tail*(16+i*4),i%2?1:2,1,i%2?"#ffc773":"#f17148");
      }
      ctx.globalAlpha=1;
    }
    hazardGrille(x,y,w,active||warning);
    box(x-1,y-6,w+2,5,"#543748");
    box(x+1,y-6,w-2,1,"#c68961");
    box(x+3,y-5,w-6,2,active?"#ffe48e":warning?"#ee8b53":"#2c243b");
    box(x-2,y-4,3,3,"#965d53");box(x+w-1,y-4,3,3,"#965d53");
  }
  const trapPainters={steam:steamVent,arc:electricCoil,fire:fireVent};
  function trapArt(s,trap,age) {
    const [x,y,w,kind]=trap, [period,on]=s.level.timing;
    trapPainters[kind]?.(x,y,w,age,age+period-on,s.t);
  }
  function surfaceArt({x,y,w,kind,speed},time) {
    if(kind==="ice") {
      box(x,y-3,w,6,"#7baed6");
      box(x+1,y-3,w-2,2,"#d5ffff");
      box(x,y+1,w,2,"#c7e8fc");
      for(let dx=6;dx<w-9;dx+=18) {
        const low=dx%3+2;
        poly("#b2efff",[[x+dx,y],[x+dx+4,y-4-low],[x+dx+6,y-3],[x+dx+11,y]]);
        box(x+dx+3,y-2,4,1,"#f1ffff");
        if((Math.floor(time*3)+dx/6)%5<1) box(x+dx+6,y-8,1,2,"#f1ffff");
      }
      return;
    }
    box(x,y-4,w,10,"#252338");
    const direction=Math.sign(speed);
    const scroll=((time*speed)%12+12)%12;
    for(let dx=scroll;dx<w-8;dx+=12) {
      const a=x+dx+3, shade="#bc925e";
      box(a+direction,y-3,3,2,shade);
      box(a+direction*2,y-1,3,2,"#f5c978");
      box(a+direction,y+1,3,2,shade);
    }
    box(x,y-4,w,1,"#e4b67b");
    box(x,y+4,w,2,"#554259");
    for(const end of [x,x+w-4]) {
      box(end,y-4,4,9,"#795e63");
      box(end+1,y-2,2,2,"#ffc879");
    }
  }
  function machineArt(machine,time) {
    const {warning,active,drop}=machineCycle(machine,time);
    const {x,y,w,h}=machineBounds(machine,drop);
    const base=machine.y;
    const lit=warning&&Math.floor(time*12)%2===0;
    const signal=active?"#ff6373":lit?"#ffd078":"#645268";
    if(machine.kind==="beam") {
      for(const edge of [x-5,x+w]) {
        box(edge,base-43,5,43,"#28283c");
        box(edge+1,base-33,2,31,"#6c637f");
        box(edge-2,base-3,9,3,"#3d374c");
        box(edge-1,y-4,7,10,"#504357");
        box(edge,y-2,5,4,signal);
      }
      if(active) {
        box(x,y-4,w,h+8,"#f9486a42");
        box(x,y-1,w,h+2,"#ff537c");
        box(x,y,w,h,"#ffe6cf");
        for(let dx=Math.floor(time*42)%9;dx<w-2;dx+=9) box(x+dx,y-2,2,1,"#ff9e9d");
      }
      return;
    }
    const mount=base-91;
    box(x-4,mount,w+8,14,"#282539");
    box(x-3,mount,w+6,3,"#917889");
    box(x,mount+5,w,8,"#524052");
    for(const end of [x,x+w-4]) box(end,mount+5,4,4,signal);
    const shaft=x+Math.floor(w/2)-4;
    box(shaft-2,mount+14,12,y-mount-12,"#4d4359");
    box(shaft,mount+14,3,y-mount-12,"#9ba1b6");
    box(x,y,w,h,"#24233a");
    box(x+1,y+1,w-2,h-3,"#70647a");
    box(x+1,y+1,w-2,2,"#ada1a8");
    for(let dx=2;dx<w-2;dx+=6) box(x+dx,y+5,3,3,active?"#ff956b":"#ffd083");
    if(warning||active) box(x,base-2,w,2,signal);
  }
  function checkpoint(s,index,x,y) {
    const lit=s.visitedChecks.has(index), current=s.cpIndex===index;
    const top=y-checkpointHeight;
    if(lit) {
      poly("#ffbf672b",[[x-6,y-27],[x+7,y-27],[x+14,y-9],[x-13,y-9]]);
      box(x-11,y-3,22,3,"#ffae613b");
      if(s.checkFlash?.index===index) {
        const flash=1-(s.t-s.checkFlash.time)/.56;
        if(flash>0) {
          ctx.globalAlpha=flash;
          poly("#fff0a35e",[[x-3,top+6],[x+5,top+6],[x+16,y-1],[x-14,y-1]]);
          box(x-9,y-27,18,2,"#ffe69b9f");
          ctx.globalAlpha=1;
        }
      }
    }
    box(x-3,top+2,6,checkpointHeight-6,"#20283c");
    box(x-1,top+3,2,checkpointHeight-8,lit?"#e5b479":"#798ba0");
    box(x-2,top,5,4,lit?"#fff0b1":"#9eabb1");
    box(x-7,y-27,14,15,"#20273d");
    box(x-5,y-25,10,12,lit?"#a06b45":"#455473");
    box(x-4,y-23,8,7,lit?"#ffbf72":"#586984");
    box(x-3,y-22,6,3,lit?current?"#fff8bd":"#ffdc95":"#323c5b");
    box(x-10,y-7,20,7,"#22293d");
    box(x-8,y-7,16,2,lit?"#e1ac72":"#8796a0");
    box(x-7,y-3,14,2,lit?"#ffc17c":"#485771");
    if(lit) {
      const wave=Math.round(Math.sin(s.t*8+x*.05)*2);
      poly("#542039",[[x+2,top+2],[x+12,top+3],[x+23,top+2+wave],[x+19,top+8+wave],
        [x+23,top+14+wave],[x+12,top+15],[x+2,top+14]]);
      poly("#f04d55",[[x+3,top+3],[x+12,top+4],[x+21,top+3+wave],[x+17,top+8+wave],
        [x+21,top+12+wave],[x+12,top+13],[x+3,top+12]]);
      poly("#ff9990",[[x+3,top+3],[x+12,top+4],[x+21,top+3+wave],
        [x+19,top+5+wave],[x+12,top+6],[x+3,top+5]]);
      box(x+4,top+6,2,5,"#d13a51");
    }
  }
  function crystal(L,x,y,time) {
    const f=Math.round(Math.sin(time*4+x)*3);
    y+=f;
    box(x-11,y-11,23,23,"#b5ffdd1f");
    poly("#5ceac4",[[x,y-9],[x+7,y],[x,y+9],[x-7,y]]);
    poly("#cbffe1",[[x,y-9],[x,y+6],[x-5,y],[x-2,y-6]]);
    box(x,y-4,2,4,white);
  }
  function gate(s) {
    const L=s.level,[x,y]=L.exit, unlocked=s.parts.size===L.modules.length;
    box(x-25,y-67,50,67,L.colors[0]);
    box(x-21,y-63,42,63,L.colors[1]);
    box(x-20,y-62,40,4,L.colors[3]);
    box(x-16,y-56,32,56,unlocked?"#2f776d":L.horizon);
    box(x-12,y-51,24,51,unlocked?"#36bda1":L.colors[0]);
    box(x-1,y-51,2,51,unlocked?"#d0ffda":L.colors[1]);
    for(let a=-1;a<=1;a++) box(x-2+a*6,y-60,4,3,unlocked?"#d0ffe2":L.glow);
    box(x-25,y-3,50,3,unlocked?"#aaffd9":L.color);
    if(unlocked) box(x-29,y-65,58,65,"#95ffbf27");
  }
  function guardFrame(g,s) {
    if(!g.hp) {
      if(g.fall) fallenGuard(g,s);
      return;
    }
    if(!ok(guard)||!visible(s,g.x-28,65,g.y-55,57)) return;
    const frame=g.flash>.13?7:g.flash>0?8:g.warm||g.alert?6:Math.floor(g.stride/5)%6;
    ctx.save();ctx.translate(Math.round(g.x),Math.round(g.y));ctx.scale(g.face,1);
    ctx.drawImage(guard,frame%6*56,Math.floor(frame/6)*56,56,56,-22,-50,56,56);
    ctx.restore();
    if(g.warm) {
      box(g.x-4,g.y-56,9,10,"#ffc58043");
      box(g.x,g.y-54,1,4,white);box(g.x,g.y-48,1,1,white);
    }
  }
  function fallenGuard(g,s) {
    const age=s.t-g.fall.started;
    if(age>=1.85||!ok(guardDown)||!visible(s,g.x-64,128,g.y-50,56)) return;
    const forward=g.fall.direction===g.face;
    const frame=Math.min(7,Math.floor(age*16));
    const dust=(age-5/16)/.3;
    ctx.save();
    if(dust>=0&&dust<1) {
      const contact=g.x+(forward?22:-26)*g.face;
      ctx.globalAlpha=(1-dust)*.62;
      for(let i=0;i<7;i++) {
        const x=contact+(i-3)*(2+4*dust);
        const y=g.y-1-Math.sin(dust*Math.PI)*(3+i%3*2);
        box(x,y,i%2?2:3,2,i%2?"#c4b9ba":"#a8a0b5");
      }
    }
    ctx.globalAlpha=Math.min(1,(1.85-age)/.32);
    ctx.translate(Math.round(g.x),Math.round(g.y));ctx.scale(g.face,1);
    ctx.drawImage(guardDown,frame*128,forward?56:0,128,56,-64,-50,128,56);
    ctx.restore();
  }
  function robotFrame(p,slot,opacity=1,atlas=robot,face=p.face) {
    if(!ok(atlas)) {box(p.x-7,p.y-40,14,40,white);return;}
    ctx.save();
    ctx.globalAlpha=opacity;
    ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(face,1);
    ctx.drawImage(atlas,slot%8*64,Math.floor(slot/8)*64,64,64,-32,-58,64,64);
    ctx.restore();
  }
  function actor(s) {
    const p=s.player, moving=p.speed>15;
    const age=s.t-(p.shotTime??-Infinity);
    const firing=s.weapon&&age<.17&&!p.hit&&!p.dash&&ok(weaponFire);
    for(const copy of s.trail) robotFrame(copy,25,copy.life*2.2);
    const slot=firing?s.weapon.index*8+(p.crouch?2:p.ground?0:4)+Number(age<.05):
      p.hit?17+Math.min(3,Math.floor((.25-p.hit)*16)):
      p.dash?26:!p.ground?9+Math.max(0,Math.min(7,Math.floor(3.5+p.vy/81))):
        p.crouch?moving?24+Math.floor(p.stride/7.6)%8:21:moving?1+Math.floor(p.stride/10)%8:0;
    if(p.ground) {
      box(p.x-12,p.y-2,24,3,ink+"bd");
      box(p.x-8,p.y-1,16,2,ink+"da");
    }
    const opacity=p.shield&&Math.floor(s.t*22)%3===1?.55:1;
    robotFrame(p,slot,opacity,firing?weaponFire:robot,firing?p.shotFace:p.face);
  }
  function foreground(s) {
    const L=s.level,cam=s.camera;
    const offset=Math.floor(cam.x*1.18)%227;
    for(let x=-offset+55;x<width;x+=227) {
      const y=height-50-Math.round(cam.y*.03);
      box(x,y,15,height-y,"#17132f4f");
      box(x+14,y,4,height-y,L.colors[1]+"55");
      box(x-4,y+9,24,5,"#25234560");
    }
    box(0,0,width,10,"#1f173c36");
  }
  return function draw(s,phase) {
    width=ctx.canvas.width;
    height=ctx.canvas.height;
    ctx.imageSmoothingEnabled=false;
    atmosphere(s);
    ctx.save();
    ctx.translate(-Math.round(s.camera.x),-Math.round(s.camera.y));
    const L=s.level;
    backSupports(s);
    roomDetails(s);
    tracks(s);
    for(const [x,y,w] of L.platforms) {
      deck(s,x,y,w);
      if(w>75&&visible(s,x,w,y-17,24)) {plant(L,x+14,y,1);plant(L,x+w-13,y,-1);}
    }
    for(const m of s.movers) deck(s,m.x,m.y,m.w,true);
    for(const surface of L.surfaces) {
      if(visible(s,surface.x,surface.w,surface.y-9,16)) surfaceArt(surface,s.t);
    }
    for(const c of L.crates) if(visible(s,c[0],c[2]+4,c[1]-3,c[3]+3)) caseArt(c);
    for(const [x,y,label] of L.signs) {
      if(!visible(s,x,52,y-72,35)) continue;
      box(x-3,y-71,Math.max(30,label.length*8+9),22,L.colors[0]);
      box(x-3,y-71,Math.max(30,label.length*8+9),2,L.colors[2]);
      text(label,x+2,y-55,L.color,12);
    }
    gate(s);
    L.checks.forEach(([x,y],i)=>{if(visible(s,x-14,38,y-checkpointHeight,checkpointHeight)) checkpoint(s,i,x,y);});
    L.modules.forEach(([x,y],i)=>{if(!s.parts.has(i)&&visible(s,x,15,y-13,26)) crystal(L,x,y,s.t);});
    for(const trap of L.traps) if(visible(s,trap[0]-10,trap[2]+20,trap[1]-52,56)) trapArt(s,trap,phase(L,trap,s.t));
    for(const m of L.machines) {
      if(visible(s,m.x-8,m.w+16,m.y-92,96)) machineArt(m,s.t);
    }
    for(const g of s.guards) guardFrame(g,s);
    for(const b of s.bolts) {
      const speed=Math.hypot(b.vx,b.vy);
      const trail=b.hero?b.color+"80":"#ff9a7280";
      for(let d=8;d>0;d-=2) box(b.x-b.vx*d/speed-1,b.y-b.vy*d/speed-2,3,5,trail);
      box(b.x-2,b.y-1,5,2,b.hero?"#cafffb":"#fff0ba");
    }
    for(const f of s.fx) box(f.x,f.y,f.life>.2?2:1,2,f.paint);
    actor(s);
    ctx.restore();
    foreground(s);
  };
}
