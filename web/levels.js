"use strict";

const hazardKinds = ["steam","arc","fire"];

// Targets include the original patrols, vents, lasers and presses.
const campaignTargets = [
  [5,6], [8,9], [11,13], [14,17], [18,21],
  [22,27], [27,33], [33,39], [40,46], [48,54],
];

const challenges = {
  foundry:{
    hint:"Дождись мостика и переходи, когда пламя стихнет. Рывок помогает перепрыгнуть пролёт.",
    hintEn:"Wait for the bridge and cross between fire bursts. Dash in midair to clear the gap.",
    bridge:{floor:0,gap:0,left:424,right:544,w:54,travel:1.19},
    emitters:[[0,590,18,"fire",1.2]],
  },
  garden:{
    hint:"Когда датчики вспыхивают, включается лазер. Пережди импульс или пройди под лучом в присяде.",
    hintEn:"The sensors flash before the laser fires. Wait for the beam to shut off or crouch under it.",
    machines:[[0,384,44,"beam",.3],[1,740,47,"beam",1.6]],
  },
  storm:{
    hint:"Катушки вспыхивают по очереди. Двигайся следом за разрядом и используй рывок на длинном участке.",
    hintEn:"The coils fire in sequence. Follow the wave of sparks and dash across the long stretches.",
    emitters:[[0,1472,16,"arc",1.68],[0,1526,16,"arc",1.12],[0,1580,16,"arc",.56]],
  },
  core:{
    hint:"Красные лампы предупреждают об ударе пресса. Проходи, пока плита поднята.",
    hintEn:"Red lights warn you before a press drops. Move through while the plate is raised.",
    machines:[[0,1032,30,"press",.44],[2,950,34,"press",1.3]],
  },
  water:{
    hint:"Лента тянет к выбросу пара. Учитывай её направление перед прыжком или рывком.",
    hintEn:"The belt pulls you toward the steam vent. Factor in its direction before a jump or dash.",
    surfaces:[[0,478,144,"belt",58],[3,1304,154,"belt",-60]],
  },
  assembly:{
    hint:"Прессы на конвейере опускаются вразнобой. Между ними есть место, чтобы переждать удар.",
    hintEn:"The presses drop at different times. Wait in the space between them for a clear opening.",
    surfaces:[[1,1518,278,"belt",63]],
    machines:[[1,1570,36,"press",.7],[1,1704,38,"press",2]],
  },
  cryo:{
    hint:"На льду Робо дольше разгоняется и тормозит. Сбавляй скорость перед краем заранее.",
    hintEn:"Robo takes longer to speed up and stop on ice. Start braking before you reach the edge.",
    surfaces:[[0,208,156,"ice",0],[4,1940,196,"ice",0]],
  },
  cargo:{
    hint:"Дождись грузовой платформы у края пролёта. С другой стороны приготовься к импульсу лазера.",
    hintEn:"Wait for the cargo platform at the edge. Watch for the laser pulse on the far side.",
    bridge:{floor:0,gap:4,left:2054,right:2176,w:58,travel:1.4},
    machines:[[0,2242,52,"beam",.8]],
  },
  grid:{
    hint:"У двух лазеров разные циклы. Остановись между ними, если впереди уже включился луч.",
    hintEn:"The lasers fire out of sync. Wait in the gap if the beam ahead is on.",
    machines:[[0,146,48,"beam",.25],[0,265,51,"beam",1.77]],
    emitters:[[5,1254,18,"arc",.35],[5,1323,18,"arc",1.25]],
  },
  escape:{
    hint:"На последнем этаже следи за пламенем, прессами и лазером. Между ловушками можно остановиться.",
    hintEn:"Watch for fire, presses and the laser on the top floor. There is room to stop between traps.",
    machines:[[11,1744,38,"press",.38],[11,1864,48,"beam",1.53],[11,2051,34,"press",2.1]],
    surfaces:[[11,1674,245,"belt",-58]],
  },
};

function machineCycle({kind,offset},time) {
  const period=kind==="press"?2.9:3.4;
  const age=(time+offset)%period;
  const warning=age<.63;
  if(kind==="beam") return {warning,active:age>=.63&&age<1.99};
  const drop=Math.max(0,Math.min(1,(age-.63)/.18,(1.45-age)/.26));
  return {warning,active:drop>0,drop};
}

function machineBounds({kind,x,y,w},drop=0) {
  return kind==="beam"?{x,y:y-39,w,h:2}:{x,y:y-76+drop*68,w,h:12};
}

const sectors = [
  {
    id:"garden", name:"Неоновая оранжерея",nameEn:"Neon Greenhouse", room:"Фитоблок", theme:"garden",
    color:"#adff9e",glow:"#74ffdb",colors:["#1a3841","#28615e","#63a288","#b8e7a1"],horizon:"#154650",
    trap:"steam",
  },
  {
    id:"storm",name:"Грозовая башня",nameEn:"Storm Tower",theme:"storm",
    color:"#a6b6ff",glow:"#69efff",colors:["#253455","#454873","#7472a9","#c8d1fd"],horizon:"#443466",
    trap:"arc",
  },
  {
    id:"core",name:"Пульс ядра",nameEn:"Core Pulse",theme:"core",
    color:"#ff9fae",glow:"#ff5b99",colors:["#322950","#6b4368","#b4567c","#ffe0b5"],horizon:"#471e45",
    trap:"fire",
  },
  {
    id:"water",name:"Водоочистка",nameEn:"Water Treatment",theme:"water",
    color:"#89f1ff",glow:"#36bfe4",colors:["#1d344e","#34667f","#67adc0","#c1ebd8"],horizon:"#19475f",
    trap:"steam",
  },
  {
    id:"assembly",name:"Сборочная линия",nameEn:"Assembly Line",theme:"assembly",
    color:"#ffe27a",glow:"#ff834e",colors:["#433249","#805064","#bc7a6e","#fff0a7"],horizon:"#643641",
    trap:"fire",
  },
  {
    id:"cryo",name:"Криосекция",nameEn:"Cryo Sector",theme:"water",
    color:"#cffaff",glow:"#8b9bff",colors:["#253151","#49678b","#92b8d0","#e1ffff"],horizon:"#323960",
    trap:"steam",
  },
  {
    id:"cargo",name:"Грузовой терминал",nameEn:"Cargo Terminal",theme:"assembly",
    color:"#ffbf8c",glow:"#efa16b",colors:["#382d48","#735576","#b58b7f","#ffe1aa"],horizon:"#543c5d",
    trap:"arc",
  },
  {
    id:"grid",name:"Распределитель",nameEn:"Power Grid",theme:"storm",
    color:"#d5ff9e",glow:"#b5ea60",colors:["#26374c","#455969","#83a77f","#e9f6af"],horizon:"#334c5d",
    trap:"arc",
  },
  {
    id:"escape",name:"Верхний шлюз",nameEn:"Upper Airlock",theme:"core",
    color:"#ffd3a2",glow:"#ff7bbc",colors:["#3d305c","#765485","#c178a0","#ffe1bd"],horizon:"#522c59",
    trap:"fire",
  },
];

const placements = [
  [.24,.53,.79], [.18,.43,.70], [.28,.57,.81], [.21,.45,.75],
  [.17,.37,.61,.82], [.24,.48,.69,.85], [.16,.38,.63,.80],
  [.16,.34,.56,.73,.88], [.19,.38,.57,.74,.88], [.15,.34,.56,.76,.89],
];

function buildSector(spec,index) {
  const count=index+3, width=1472+136*index;
  const lowest=146+(count-1)*130;
  const storeys=Array.from({length:count},(_,floor)=>lowest-floor*130);
  const platforms=[],crates=[],traps=[],guards=[],checks=[],movers=[],modules=[],signs=[];
  const moduleCount=Math.min(5,2+Math.floor(index/2));
  const moduleFloors=new Set(Array.from({length:moduleCount},(_,i)=>Math.ceil((i+1)*count/moduleCount)-1));
  for(const [floor,y] of storeys.entries()) {
    const face=floor%2?-1:1;
    const left=floor>0&&face===1?103:32, right=face===-1?width-103:width-32;
    const entry=face===1?(floor===0?82:137):width-137, dock=face===1?width-71:71;
    signs.push([face===1?entry+26:entry-59,y,String(floor+1).padStart(2,"0")+(face===1?" →":" ←")]);
    if(floor>0) checks.push([entry,y,face]);

    const floorPlan=index<3?(floor+index)%4:
      index<7?(floor*3+index)%7:(floor+index)%3+7;
    const marks=placements[floorPlan];
    const spans=[];
    let previous=left;
    for(const [gap,mark] of marks.entries()) {
      const center=Math.round(left+(right-left)*mark);
      const shuttle=index>=5 && gap===1 && (floor+index)%4===1;
      const opening=shuttle?86:31+index*2+((floor*7+gap*5+index)%13);
      const border=center-Math.floor(opening/2), end=border+opening;
      spans.push([previous,border]);
      if(shuttle) {
        movers.push({x:border+12,y:y+12,w:37,toX:end-43,toY:y+12,wait:.20,travel:.95,offset:.15*floor});
      }
      previous=end;
    }
    spans.push([previous,right]);
    for(const [a,b] of spans) platforms.push([a,y,b-a]);

    // Leave room on both sides of each hazard and keep the lift landings clear.
    const interior=spans.slice(1,-1).filter(([a,b])=>b-a>137);
    let crateIndex=-1;
    if(interior.length && (floor+index)%3!==0) {
      crateIndex=(floor+index)%interior.length;
      const [a,b]=interior[crateIndex], h=14+((floor+index*2)%10);
      crates.push([Math.round((a+b)/2)-10,y-h,22+(floor%4),h]);
    }
    const other=interior.filter((_,i)=>i!==crateIndex);
    if(other.length) {
      const [a,b]=other[(floor+index)%other.length];
      const size=13+Math.min(10,index);
      const kind=index>3 && floor%4===2?"arc":spec.trap;
      traps.push([Math.round((a+b)/2)-Math.floor(size/2),y,size,kind,((floor*37+index*19)%200)/100]);
    }
    if((floor+index)%2===0 || index>=6) {
      const patrol=17+index;
      const obstacles=[...crates.filter(c=>c[1]+c[3]===y).map(c=>[c[0],c[2]]),
        ...traps.filter(t=>t[1]===y).map(t=>[t[0],t[2]])];
      const order=face===1?[...spans].reverse():spans;
      for(const [a,b] of order) {
        const low=Math.max(a+patrol+82,face===1?entry+132:dock+224);
        const high=Math.min(b-patrol-82,face===1?dock-224:entry-132);
        const x0=face===1?high:low;
        let placed=false;
        for(let x=x0;x>=low&&x<=high;x-=face*15) {
          if(obstacles.some(([left,w])=>x+patrol+69>left&&x-patrol-69<left+w)) continue;
          guards.push([x,y,x-patrol,x+patrol]);
          placed=true;
          break;
        }
        if(placed) break;
      }
    }
    if(moduleFloors.has(floor)) modules.push([dock-face*48,y-22]);
    if(floor+1<count) {
      const x=face===1?width-112:32;
      movers.push({x,y,w:80,toY:storeys[floor+1],wait:1.05,
        travel:1.45+((floor+index)%4)*.11,offset:((floor*41+index*9)%218)/100});
    }
  }
  const lastDirection=(count-1)%2?-1:1;
  const exit=[lastDirection===1?width-71:71,storeys[count-1]];
  return {
    ...spec,width,height:lowest+66,voidY:lowest+37,storeys,
    spawn:{x:82,y:lowest,face:1},platforms,crates,guards,traps,checks,modules,movers,signs,exit,
    timing:[3.25-index*.085,.83+index*.027,.51-index*.016,1.92-index*.053],
  };
}

function assignStageHazards(level) {
  const route=level.storeys.flatMap((y,floor)=>level.traps.filter(trap=>trap[1]===y)
    .sort((a,b)=>(a[0]-b[0])*(floor%2?-1:1)));
  // Keep the first existing example of each required kind along the route.
  const reserved=new Set(hazardKinds.map(kind=>route.find(trap=>trap[3]===kind)));
  const replacements=route.filter(trap=>!reserved.has(trap));
  for(const kind of hazardKinds) {
    if(route.some(trap=>trap[3]===kind)) continue;
    const slot=replacements.shift();
    if(slot) slot[3]=kind;
  }
  return level;
}

function populateDecks(level,index) {
  for(const [floor,y] of level.storeys.entries()) {
    const face=floor%2?-1:1;
    const dock=face>0?level.width-71:71;
    const entry=floor===0?level.spawn.x:(level.checks.find(cp=>cp[1]===y)?.[0]??level.spawn.x);
    const decks=level.platforms.filter(p=>p[1]===y).map(([x,_,w])=>[x,x+w]);
    const guardRanges=level.guards.filter(g=>g[1]===y).map(g=>[g[2],g[3]]);
    const boxes=level.crates.filter(o=>o[1]+o[3]===y).map(o=>[o[0],o[0]+o[2]]);
    const emitters=level.traps.filter(o=>o[1]===y).map(o=>[o[0],o[0]+o[2]]);
    const pickups=level.modules.filter(item=>Math.abs(item[1]-y)<30).map(([x])=>[x-13,x+13]);
    const clearSpans=[];
    const distance=(x,interval)=>Math.max(interval[0]-x,x-interval[1],0);
    const farFrom=(x,areas,clear)=>areas.every(interval=>distance(x,interval)>=clear);
    const guardGoal=index===0?(floor===1?1:2):index<3?1+Number(floor%2===0):2+Number(index>=6&&floor%2===0);
    const find=(edge,entrySpace,dockSpace,accept,preferred=null)=>{
      let choice=null, score=-Infinity;
      const occupied=[...boxes,...emitters,...guardRanges,...clearSpans,...pickups];
      for(const [a,b] of decks) {
        for(let x=a+edge;x<=b-edge;x+=12) {
          if(Math.abs(x-entry)<entrySpace||Math.abs(x-dock)<dockSpace||!accept(x)) continue;
          const space=Math.min(Math.abs(x-entry),Math.abs(x-dock),x-a+60,b-x+60,
            ...occupied.map(interval=>distance(x,interval)));
          const value=preferred===null?space:space-Math.abs(x-preferred);
          if(value>score) {choice=x;score=value;}
        }
      }
      return choice;
    };

    while(guardRanges.length<guardGoal) {
      const walk=16+Math.min(index,7);
      const x=find(walk+80,154,226,spot=>
        farFrom(spot,guardRanges,148+walk)&&farFrom(spot,[...boxes,...emitters],60+walk));
      if(x===null) break;
      level.guards.push([x,y,x-walk,x+walk]);
      guardRanges.push([x-walk,x+walk]);
    }

    // Reserve the former beam spans to preserve existing obstacle and checkpoint positions.
    if(index>=2&&(index>=7||(floor+index)%2===0)) {
      const w=57+Math.min(index,9)*3;
      const x=find(Math.ceil(w/2)+46,97,107,spot=>
        farFrom(spot,boxes,w/2+55)&&farFrom(spot,emitters,w/2+65)&&
        farFrom(spot,guardRanges,w/2+88)&&farFrom(spot,pickups,w/2+44));
      if(x!==null) {
        const left=Math.round(x-w/2);
        clearSpans.push([left,left+w]);
      }
    }

    const crateGoal=index===0?boxes.length+1:2+Number(index>=4)+Number(index>=8&&(floor+index)%2===0);
    while(boxes.length<crateGoal) {
      const x=find(97,84,90,spot=>farFrom(spot,[...boxes,...emitters],93)&&
        farFrom(spot,guardRanges,90)&&farFrom(spot,clearSpans,73)&&farFrom(spot,pickups,54));
      if(x===null) break;
      const h=15+(floor*7+boxes.length*3+index)%9;
      const w=22+boxes.length%3*2;
      level.crates.push([x-11,y-h,w,h]);
      boxes.push([x-11,x-11+w]);
    }
    const trapGoal=index<4?2:2+Number((floor+index)%2===0)+Number(index>=8&&floor%3===1);
    while(emitters.length<trapGoal) {
      const x=find(119,98,104,spot=>farFrom(spot,boxes,87)&&farFrom(spot,emitters,96)&&
        farFrom(spot,guardRanges,97)&&farFrom(spot,clearSpans,70)&&farFrom(spot,pickups,53));
      if(x===null) break;
      const kind=index===0?"steam":(floor+emitters.length)%3===0?"arc":level.trap;
      const w=14+Math.min(index,8);
      level.traps.push([x-7,y,w,kind,((floor*27+index*13+emitters.length*91)%247)/100]);
      emitters.push([x-7,x-7+w]);
    }
    if(index>=5) {
      const middle=entry+(dock-entry)*.53;
      const x=find(42,260,240,spot=>
        farFrom(spot,guardRanges,105)&&farFrom(spot,[...boxes,...emitters],45)&&
        farFrom(spot,clearSpans,38),middle);
      if(x!==null) level.checks.push([x,y,face]);
    }
  }
  return assignStageHazards(level);
}

function addChallenge(level) {
  const {bridge,hint,hintEn,machines=[],surfaces=[],emitters=[]}=challenges[level.id];
  const yAt=floor=>level.storeys[floor];
  level.hint=hint;
  level.hintEn=hintEn;
  level.machines=machines.map(([floor,x,w,kind,offset])=>({x,y:yAt(floor),w,kind,offset}));
  level.surfaces=surfaces.map(([floor,x,w,kind,speed])=>({x,y:yAt(floor),w,kind,speed}));
  for(const [floor,x,w,kind,offset] of emitters) level.traps.push([x,yAt(floor),w,kind,offset]);
  if(bridge) {
    const {floor,gap,left,right,w,travel}=bridge, y=yAt(floor);
    const decks=level.platforms.filter(p=>p[1]===y);
    decks[gap][2]=left-decks[gap][0];
    const far=decks[gap+1];
    far[2]-=right-far[0];
    far[0]=right;
    level.movers.push({x:left-17,y,w,toX:right-w+17,toY:y,wait:.58,travel,offset:.3});
  }
  return level;
}

function fillDifficulty(level,index) {
  const [guardTarget,trapTarget]=campaignTargets[index];
  const protectedPoints=[
    [level.spawn.x,level.spawn.y],level.exit,
    ...level.modules.map(([x,y])=>[x,y+22]),
  ];
  const floors=level.storeys.map((y,order)=>({
    y,order,
    decks:level.platforms.filter(p=>p[1]===y).map(([x,_,w])=>[x,x+w]),
    guards:level.guards.filter(g=>g[1]===y).map(g=>[g[2],g[3]]),
    traps:level.traps.filter(t=>t[1]===y).map(([x,_,w])=>[x,x+w]),
    machines:level.machines.filter(m=>m.y===y).map(m=>[m.x,m.x+m.w]),
    surfaces:level.surfaces.filter(s=>s.y===y).map(s=>[s.x,s.x+s.w]),
    crates:level.crates.filter(c=>c[1]+c[3]===y).map(c=>[c[0],c[0]+c[2]]),
    checks:level.checks.filter(c=>c[1]===y).map(([x])=>[x,x]),
    landings:[
      ...level.movers.filter(m=>m.y===y||m.toY===y).map(m=>[
        Math.min(m.x,m.toX??m.x),Math.max(m.x,m.toX??m.x)+m.w,
      ]),
      ...protectedPoints.filter(([,pointY])=>Math.abs(pointY-y)<=2).map(([x])=>[x,x]),
    ],
  }));
  const guardRadius=16+Math.min(index,6), trapRadius=8+Math.floor(index/3);
  const clearance={
    guards:{edge:66,guards:136,traps:61,machines:80,surfaces:28,crates:33,checks:138,landings:168},
    traps:{edge:60,guards:61,traps:78,machines:69,surfaces:26,crates:43,checks:66,landings:83},
  };
  function openSpot(floor,type,radius) {
    const {edge,...gaps}=clearance[type];
    const spacing=Object.entries(gaps);
    let best=null, mostRoom=-Infinity;
    for (const [left,right] of floor.decks) {
      const inset=edge+radius;
      for (let x=left+inset;x<=right-inset;x+=10) {
        let room=Math.min(x-left,right-x)-inset;
        for (const [other,gap] of spacing) {
          for (const [a,b] of floor[other]) {
            room=Math.min(room,Math.max(a-x,x-b,0)-gap-radius);
          }
          if (room<0) break;
        }
        if (room>=0 && room>mostRoom) { best=x; mostRoom=room; }
      }
    }
    return best;
  }
  function fill(type,remaining,radius,place) {
    // Fill less crowded floors first, with a preference for the upper floors.
    while (remaining>0) {
      const ordered=[...floors].sort((a,b)=>a[type].length-b[type].length||b.order-a.order);
      let placed=false;
      for (const floor of ordered) {
        const x=openSpot(floor,type,radius);
        if (x===null) continue;
        place(floor,x);
        floor[type].push([x-radius,x+radius]);
        placed=true;
        break;
      }
      if (!placed) break;
      remaining--;
    }
  }
  // Append patrols so saved guard health still refers to the same enemies.
  fill("guards",guardTarget-level.guards.length,guardRadius,(floor,x)=>{
    level.guards.push([x,floor.y,x-guardRadius,x+guardRadius]);
  });
  fill("traps",trapTarget-level.traps.length-level.machines.length,trapRadius,(floor,x)=>{
    const kind=hazardKinds[(index+floor.order+floor.traps.length)%hazardKinds.length];
    const offset=(floor.order*.47+x*.011+index*.31)%level.timing[0];
    level.traps.push([x-trapRadius,floor.y,trapRadius*2,kind,offset]);
  });
  return level;
}

const CHAPTERS = [
  {
    name:"Литейный цех",nameEn:"Foundry", id:"foundry", theme:"foundry", color:"#ffbc69",glow:"#ff743d",
    colors:["#16283b","#284358","#5d7e8a","#aec8be"], horizon:"#382928",
    width:FOUNDRY.width,height:FOUNDRY.height,voidY:443,
    storeys:FOUNDRY.floors.map(f=>f.y),
    spawn:{x:82,y:406,face:1},
    platforms:FOUNDRY.floors.flatMap(f=>f.sections.map(([a,b])=>[a,f.y,b-a])),
    crates:FOUNDRY.crates.map(c=>[c.x,c.y,c.width,c.height]),
    movers:FOUNDRY.lifts.map(lift=>({x:lift.x,y:lift.lower,w:lift.width,toY:lift.upper,wait:1.05,travel:1.55,offset:lift.offset})),
    modules:FOUNDRY.modules.map(m=>[m.x,m.y]),
    checks:FOUNDRY.checkpoints.map(cp=>[cp.x,cp.y,cp.floor===2?-1:1]),
    guards:FOUNDRY.guards.map(g=>[g.x,g.y,g.left,g.right]),
    traps:FOUNDRY.vents.map((g,i)=>[g.x-9,g.y,18,i===0?"fire":"steam",g.offset]),
    exit:[FOUNDRY.exit.x,FOUNDRY.exit.y],timing:[3.3,.83,.52,1.95],signs:[[114,406,"01 ↓"],[1261,276,"02 ←"],[147,146,"03 →"]],
  },
  ...sectors.map((spec,i)=>buildSector(spec,i+1)),
].map(populateDecks).map(addChallenge).map(fillDifficulty);
