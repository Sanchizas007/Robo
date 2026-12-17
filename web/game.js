"use strict";

const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d", {alpha:false});
const draw = createPainter(ctx);
const portraitMedia = matchMedia("(orientation: portrait)");
document.documentElement.classList.toggle("netlify-site",location.hostname.endsWith(".netlify.app"));
const $ = id => document.getElementById(id);
const controls = [...document.querySelectorAll("[data-control]")];
const shootButton = $("shoot");
const binding = {ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",ArrowDown:"down",KeyS:"down",
  ArrowUp:"jump",KeyW:"jump",Space:"jump",ShiftLeft:"dash",ShiftRight:"dash",KeyX:"dash",KeyJ:"shoot"};
const keys = new Set(), pointers = new Map(), actions = new Map();
const maxHealth = 3, half = 8, dt = 1/120;
const standingHeight = 43, crouchingHeight = 35;
const checkpointHeight = 52;
const stanceBoost = 1.5;
const saveKey = "robo-campaign-v3";
const progress = {cleared:[],checkpoints:{},details:startingDetails,rewardedModules:{}};
const validModules = (level,ids) => Array.isArray(ids)
  ? [...new Set(ids.filter(i=>Number.isInteger(i)&&i>=0&&i<level.modules.length))] : [];
try {
  const stored = JSON.parse(localStorage.getItem(saveKey));
  if (stored?.checkpoints && typeof stored.checkpoints==="object") progress.checkpoints=stored.checkpoints;
  if (Array.isArray(stored?.cleared)) {
    progress.cleared=CHAPTERS.filter(level=>stored.cleared.includes(level.id)).map(level=>level.id);
  } else {
    const record=stored || JSON.parse(localStorage.getItem("robo-campaign-v2"));
    if (Number.isInteger(record?.unlocked)) {
      const advancement=record.unlocked+(!stored&&record.complete?1:0);
      const unlocked=Math.min(CHAPTERS.length-1,Math.max(0,advancement));
      const count=stored&&record.complete&&unlocked===CHAPTERS.length-1?CHAPTERS.length:unlocked;
      progress.cleared=CHAPTERS.slice(0,count).map(level=>level.id);
    }
  }
  const hasWallet=Number.isSafeInteger(stored?.details)&&stored.details>=0;
  if (hasWallet) progress.details=stored.details;
  for (const [index,level] of CHAPTERS.entries()) {
    const record=progress.checkpoints[level.id];
    const cleared=progress.cleared.includes(level.id);
    const rewarded=hasWallet?validModules(level,stored.rewardedModules?.[level.id]):
      cleared?level.modules.map((_,i)=>i):validModules(level,record?.parts);
    if (rewarded.length) progress.rewardedModules[level.id]=rewarded;
    if (hasWallet) continue;
    progress.details+=rewarded.length*moduleDetails+(cleared?clearDetails(index):0);
    if (workshopAvailable(index)&&Number.isInteger(record?.ammo)) {
      record.weapon="05-impuls";
      if (Array.isArray(record.guardHp)) record.guardHp=record.guardHp.map(hp=>hp*guardHealth/2);
    }
  }
} catch (_) {}
function saveProgress() {
  try { localStorage.setItem(saveKey,JSON.stringify(progress)); } catch (_) {}
}

let mode = "menu", state, shop;
const isCleared = level => progress.cleared.includes(level.id);
const nextChapter = () => CHAPTERS.findIndex(level=>!isCleared(level));
const clamp = (n, a, b) => Math.max(a, Math.min(b,n));
const stoodOn = (p, x, w) => p.x+half>x && p.x-half<x+w;
const pressed = action => [...keys].some(code=>binding[code]===action) || [...pointers.values()].includes(action);
const take = action => {
  if ((actions.get(action) || 0) <= 0) return false;
  actions.delete(action);
  return true;
};
function resetInput() {
  keys.clear();
  pointers.clear();
  actions.clear();
  showHeld();
}
function showHeld() {
  controls.forEach(c=>c.classList.toggle("held",pressed(c.dataset.control)));
}
function request(action) {
  if (action==="jump" || action==="dash") actions.set(action, .15);
  if (action==="shoot" && state.ammo>0) actions.set(action, .15);
}

function showMenu() {
  resetInput();
  mode = "menu";
  $("play").hidden = true;
  $("menu").hidden = false;
  $("overlay").hidden = true;
  $("workshop").hidden = true;
  $("start").textContent = t(nextChapter()>0?"resume":"start");
  $("menu-details").textContent = progress.details;
}
function panel(title, detail, buttons) {
  resetInput();
  $("panel-title").textContent = title;
  $("panel-detail").textContent = detail;
  $("pause-language").hidden=mode!=="paused";
  $("panel-actions").replaceChildren();
  $("panel-actions").classList.toggle("level-picker",mode==="levels");
  for (const item of buttons) {
    const node = document.createElement("button");
    node.type = "button";
    node.className = item.className || "secondary";
    if (item.chapter !== undefined) {
      const chapter=CHAPTERS[item.chapter];
      const label = document.createElement("strong");
      label.textContent = String(item.chapter+1).padStart(2,"0");
      const name = document.createElement("strong");
      name.textContent = item.text;
      const floors = document.createElement("small");
      floors.textContent = t("levelFloors",{count:chapter.storeys.length});
      const stage = document.createElement("span");
      stage.className = "chapter-info";
      stage.append(name,floors);
      const status = document.createElement("small");
      status.textContent = t(isCleared(chapter)?"cleared":"open");
      node.style.setProperty("--chapter", chapter.color);
      node.append(label,stage,status);
    } else node.textContent = item.text;
    node.addEventListener("click",item.run);
    $("panel-actions").append(node);
  }
  $("overlay").hidden=false;
}
function chooseLevel() {
  mode="levels";
  const list=CHAPTERS.map((level,i)=>({text:localizedName(level),chapter:i,className:"chapter",run:()=>enterLevel(i,chooseLevel)}));
  panel(t("chooseLevel"),t("allLevelsOpen"),[...list,{text:t("back"),run:showMenu}]);
}
function showPausePanel() {
  const {hint,hintEn}=state.level;
  panel(t("paused"),language==="en"?hintEn:hint,[
    {text:t("resume"),className:"primary",run:togglePause},
    {text:t("restartLevel"),run:()=>start(state.index,false)},
    {text:t("mainMenu"),run:showMenu},
  ]);
}
function togglePause() {
  if (mode==="paused") {
    mode="play";
    $("overlay").hidden=true;
    document.activeElement.blur();
  } else if (mode==="play") {
    mode="paused";
    showPausePanel();
  }
}
function selectLanguage(newLanguage) {
  if (newLanguage===language) return;
  language=newLanguage;
  try { localStorage.setItem(languageKey,language); } catch (_) {}
  updateLanguage();
  if (mode==="menu") showMenu();
  if (mode==="paused") {
    updateHud();
    updateToast();
    draw(state,trapPhase);
    showPausePanel();
  }
}
function finished() {
  const next=state.index+1;
  const hasNext=next<CHAPTERS.length;
  const wasComplete=nextChapter()===-1;
  const earned=isCleared(state.level)?0:clearDetails(state.index);
  if (earned) {
    progress.cleared.push(state.level.id);
    progress.details+=earned;
    updateHud();
  }
  const showEnding=nextChapter()===-1 && (!wasComplete||!hasNext);
  delete progress.checkpoints[state.level.id];
  saveProgress();
  mode="complete";
  const buttons=hasNext&&!showEnding ? [{text:t("nextLevel"),className:"primary",run:()=>enterLevel(next)}] : [];
  const summary=showEnding?t("campaignCleared",{count:CHAPTERS.length}):t("levelCleared",{name:localizedName(state.level)});
  panel(t(showEnding?"escaped":"gateOpen"),
    summary+(earned?t("clearReward",{parts:earned}):""),
    [...buttons,{text:t("chooseLevel"),run:()=>{showMenu();chooseLevel();}},{text:t("mainMenu"),run:showMenu}]);
}
function savedLoadout(index) {
  const record=progress.checkpoints[CHAPTERS[index].id];
  const weapon=workshopAvailable(index)?byWeaponId.get(record?.weapon):undefined;
  const ammo=weapon&&Number.isInteger(record.ammo)?clamp(record.ammo,0,weapon.capacity):0;
  return {weapon,ammo};
}
const hitCount = count => t(count===1?"hitsOne":"hitsMany",{count});
function enterLevel(index,back=showMenu) {
  if (!workshopAvailable(index)) { start(index); return; }
  resetInput();
  mode="workshop";
  const owned=savedLoadout(index);
  shop={index,back,weapon:owned.weapon||workshopOrder[0],owned,rounds:0};
  $("menu").hidden=true;
  $("play").hidden=true;
  $("overlay").hidden=true;
  $("workshop").hidden=false;
  $("shop-level").textContent=t("workshopLevel",{number:index+1,name:localizedName(CHAPTERS[index])});
  $("shop-details").textContent=progress.details;
  const list=$("shop-list");
  list.replaceChildren();
  for (const weapon of workshopOrder) {
    const button=document.createElement("button");
    button.type="button";
    button.className="shop-item";
    button.dataset.weapon=weapon.id;
    button.disabled=Boolean(owned.weapon&&owned.weapon!==weapon);
    const img=document.createElement("img");
    img.src=weaponPreview(weapon);
    img.alt="";
    img.width=64;
    img.height=32;
    const label=document.createElement("span");
    const name=document.createElement("strong");
    const price=document.createElement("small");
    name.textContent=localizedName(weapon);
    price.textContent=t("weaponListing",{hits:hitCount(weapon.hits),price:weapon.roundPrice});
    label.append(name,price);
    button.append(img,label);
    button.addEventListener("click",()=>selectWeapon(weapon));
    list.append(button);
  }
  selectWeapon(shop.weapon);
  const selected=Array.from(list.children).find(button=>button.dataset.weapon===shop.weapon.id);
  selected?.focus();
}
function selectWeapon(weapon) {
  if (mode!=="workshop" || (shop.owned.weapon&&shop.owned.weapon!==weapon)) return;
  shop.weapon=weapon;
  shop.rounds=shop.owned.weapon?0:weapon.hits;
  updateWorkshop();
}
function updateWorkshop() {
  const {weapon,owned,rounds}=shop;
  const equipment=owned.weapon?0:weapon.price;
  const total=equipment+rounds*weapon.roundPrice;
  const deficit=total-progress.details;
  for (const button of $("shop-list").children) {
    button.setAttribute("aria-pressed",String(button.dataset.weapon===weapon.id));
  }
  const name=localizedName(weapon);
  $("shop-weapon-image").src=weaponPreview(weapon);
  $("shop-weapon-image").alt=name;
  $("shop-weapon-name").textContent=name;
  $("shop-weapon-stats").textContent=t("weaponStats",{
    hits:hitCount(weapon.hits),range:weapon.range,interval:weapon.interval.toLocaleString(language),
  });
  $("shop-prices").textContent=t("workshopPrices",{
    weapon:owned.weapon?t("weaponOwned"):t("weaponPrice",{price:weapon.price}),
    price:weapon.roundPrice,ammo:owned.ammo+rounds,capacity:weapon.capacity,
  });
  $("shop-rounds").textContent=rounds;
  $("shop-less").disabled=rounds===0;
  $("shop-more").disabled=rounds+owned.ammo>=weapon.capacity;
  $("shop-status").textContent=deficit>0?t("morePartsNeeded",{count:deficit}):
    owned.weapon&&!rounds?t("loadoutEquipped",{name}):t("partsLeft",{count:progress.details-total});
  $("shop-status").classList.toggle("short",deficit>0);
  $("shop-buy").textContent=total?t("buyFor",{price:total}):t("buyAndStart");
  $("shop-buy").disabled=total===0||deficit>0;
  $("shop-skip").textContent=t(owned.weapon?"resume":"enterUnarmed");
}
function adjustRounds(delta) {
  if (mode!=="workshop") return;
  shop.rounds=clamp(shop.rounds+delta,0,shop.weapon.capacity-shop.owned.ammo);
  updateWorkshop();
}
function leaveWorkshop() {
  const back=shop.back;
  showMenu();
  if (back!==showMenu) back();
}
function buyLoadout() {
  if (mode!=="workshop") return;
  const {index,weapon,rounds}=shop;
  const owned=savedLoadout(index);
  if (owned.weapon&&owned.weapon!==weapon) return;
  const price=(owned.weapon?0:weapon.price)+rounds*weapon.roundPrice;
  if (!price||price>progress.details||rounds+owned.ammo>weapon.capacity) return;
  const id=CHAPTERS[index].id;
  progress.details-=price;
  progress.checkpoints[id]={...progress.checkpoints[id],weapon:weapon.id,ammo:owned.ammo+rounds};
  saveProgress();
  start(index);
}
function cameraX({player:p,level}) {
  const lead=portraitMedia.matches?canvas.width*.17:21;
  const anchor=portraitMedia.matches?canvas.width*.50:218;
  return clamp(p.x-anchor+p.face*lead,0,Math.max(0,level.width-canvas.width));
}
function cameraY({player:p,level}) {
  const anchor=portraitMedia.matches?canvas.height*.64:195;
  return clamp(p.y-anchor,0,Math.max(0,level.height-canvas.height));
}
function snapCamera() {
  state.camera.x=cameraX(state);
  state.camera.y=cameraY(state);
}
function syncViewport() {
  if (!state || !canvas.clientWidth || !canvas.clientHeight) return;
  const width=portraitMedia.matches?256:480;
  const height=portraitMedia.matches?Math.round(width*canvas.clientHeight/canvas.clientWidth):270;
  if (canvas.width===width && canvas.height===height) return;
  canvas.width=width;
  canvas.height=height;
  snapCamera();
  if (mode==="paused") draw(state,trapPhase);
}
function start(i, resume=true) {
  const level=CHAPTERS[i];
  const {weapon,ammo}=savedLoadout(i);
  if (!resume) {
    if (weapon) progress.checkpoints[level.id]={weapon:weapon.id,ammo};
    else delete progress.checkpoints[level.id];
    saveProgress();
  }
  const record=resume?progress.checkpoints[level.id]:null;
  const cpIndex=Number.isInteger(record?.point)&&level.checks[record.point]?record.point:-1;
  const spawn=level.spawn;
  const cp=cpIndex>=0?{x:level.checks[cpIndex][0],y:level.checks[cpIndex][1],face:level.checks[cpIndex][2]}:spawn;
  const checkRanks=level.checks.map(([x,y,face])=>(level.height-y)*level.width+(face>0?x:level.width-x));
  const savedRank=checkRanks[cpIndex]??-1;
  const visits=Array.isArray(record?.visitedChecks)
    ? record.visitedChecks.filter(index=>Number.isInteger(index)&&index>=0&&index<level.checks.length)
    : checkRanks.flatMap((rank,index)=>rank<=savedRank?[index]:[]);
  const visitedChecks=new Set(visits);
  if (cpIndex>=0) visitedChecks.add(cpIndex);
  const parts=new Set(validModules(level,record?.parts));
  state={level,index:i,t:0,player:createPlayer(cp),cp,cpIndex,storey:floorIndex(level,cp.y),
    parts,weapon,ammo,bolts:[],fx:[],trail:[],toast:null,lastDash:0,
    cover:[...level.crates,...level.platforms.map(([x,y,w])=>[x,y,w,15])],
    checkRanks,visitedChecks,checkFlash:null,
    camera:{x:0,y:0},
    guards:level.guards.map(([x,y,left,right],j)=>({x,y,left,right,face:j%2?-1:1,patrol:j%2?-1:1,
      cool:.7+.3*j,warm:0,flash:0,stride:0,alert:false,aim:null,storey:floorIndex(level,y),
      hp:Number.isInteger(record?.guardHp?.[j])?clamp(record.guardHp[j],0,guardHealth):guardHealth})),
    movers:level.movers.map(spec=>({...spec,x0:spec.x,y0:spec.y,px:spec.x,py:spec.y})),
  };
  resetInput();
  mode="play";
  $("menu").hidden=true;
  $("play").hidden=false;
  $("overlay").hidden=true;
  $("workshop").hidden=true;
  $("ammo").hidden=$("shoot-key").hidden=shootButton.hidden=!weapon;
  syncViewport();
  snapCamera();
  document.activeElement.blur();
  const objective=level.id==="foundry"?"foundryObjective":"objective";
  notice(cpIndex>=0?"resumeCheckpoint":objective,4,{floors:level.storeys.length});
  updateHud();
}
function createPlayer(spawn) {
  return {x:spawn.x,y:spawn.y,face:spawn.face,vx:0,vy:0,ground:true,riding:null,health:maxHealth,
    coyote:.1,hit:0,shield:.12,dash:0,dashWait:0,airDash:false,crouch:false,jumping:false,stride:0,speed:0,
    shotWait:0,shotFace:spawn.face};
}
function notice(key,seconds=2.6,values,reward=0) {
  state.toast={key,values,reward,until:state.t+seconds};
  updateToast();
}
function updateToast() {
  const toast=state.toast;
  $("toast").textContent=toast?t(toast.key,toast.values)+(toast.reward?t("moduleReward",{parts:toast.reward}):""):"";
}
function floorIndex(level,y) {
  let closest=0;
  for (let i=1;i<level.storeys.length;i++) {
    if (Math.abs(level.storeys[i]-y)<Math.abs(level.storeys[closest]-y)) closest=i;
  }
  return closest;
}
function saveCheckpoint() {
  const record={point:state.cpIndex,parts:[...state.parts],visitedChecks:[...state.visitedChecks]};
  if (state.weapon) {
    record.weapon=state.weapon.id;
    record.ammo=state.ammo;
    record.guardHp=state.guards.map(g=>g.hp);
  }
  progress.checkpoints[state.level.id]=record;
  saveProgress();
}
function updateHud() {
  const tags={
    location:(state.index+1)+"/"+CHAPTERS.length+" · "+localizedName(state.level),
    floor:t("floor",{current:state.storey+1,total:state.level.storeys.length}),
    chips:"◆ "+state.parts.size+"/"+state.level.modules.length,
    "play-details":String(progress.details),
  };
  for (const [id,value] of Object.entries(tags)) if ($(id).textContent!==value) $(id).textContent=value;
  if (state.weapon) {
    const ammo=localizedName(state.weapon)+" · "+state.ammo+"/"+state.weapon.capacity;
    if ($("ammo").textContent!==ammo) $("ammo").textContent=ammo;
    shootButton.disabled=state.ammo===0;
  }
  $("charge").style.transform="scaleX("+clamp(1-state.player.dashWait/.83,0,1)+")";
  const health=t("energy",{current:state.player.health,total:maxHealth});
  if ($("health").getAttribute("aria-label")!==health) {
    $("health").setAttribute("aria-label",health);
    [...$("health").children].forEach((item,i)=>item.classList.toggle("off",i>=state.player.health));
  }
}

function burst(x,y,paint,count=9) {
  for (let n=0;n<count;n++) {
    const angle=n*2.4+state.t, speed=20+(n%5)*18;
    state.fx.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.3+n%4*.075,paint});
  }
}
function respawn() {
  state.player=createPlayer(state.cp);
  state.storey=floorIndex(state.level,state.cp.y);
  state.player.shield=.9;
  state.bolts.length=0;
  state.trail.length=0;
  actions.delete("shoot");
  for (const g of state.guards) {
    g.aim=null;
    g.warm=0;
  }
  snapCamera();
  notice(state.cpIndex<0?"respawnEntry":"respawnCheckpoint");
}
function damage(direction) {
  const p=state.player;
  if (p.dash || p.shield) return;
  burst(p.x,p.y-27,"#ffad9e",14);
  if (--p.health<=0) {
    respawn();
    return;
  }
  p.hit=.25;
  p.shield=.86;
  p.vx=(direction||-1)*100;
  p.vy=-126;
  p.riding=null;
  p.ground=false;
}
function moverTick(m) {
  const cycle=2*(m.wait+m.travel);
  const elapsed=(state.t+m.offset)%cycle;
  const factor=elapsed<m.wait+m.travel?clamp((elapsed-m.wait)/m.travel,0,1):
    clamp(1-(elapsed-2*m.wait-m.travel)/m.travel,0,1);
  m.px=m.x;
  m.py=m.y;
  m.x=m.x0+((m.toX ?? m.x0)-m.x0)*factor;
  m.y=m.y0+(m.toY-m.y0)*factor;
}
function support(p,from,to) {
  let best=null;
  const see=(x,y,w,previous,ride) => {
    if (stoodOn(p,x,w) && from<=previous+.8 && to>=y && (!best||y<best.y)) best={y,ride};
  };
  for (const [x,y,w] of state.level.platforms) see(x,y,w,y,null);
  for (const [x,y,w] of state.level.crates) see(x,y,w,y,null);
  for (const m of state.movers) see(m.x,m.y,m.w,m.py,m);
  return best;
}
function recoverBottom(p) {
  const L=state.level, floor=L.storeys[0];
  let closest=L.spawn.x, distance=Infinity;
  for (const [x,y,w] of L.platforms) {
    if (y!==floor) continue;
    const inset=Math.min(half+6,w/2);
    for (const edge of [x+inset,x+w-inset]) {
      const gap=Math.abs(p.x-edge);
      if (gap<distance) { closest=edge; distance=gap; }
    }
  }
  Object.assign(p,{x:closest,y:floor,vx:0,vy:0,ground:true,riding:null,coyote:.1,
    dash:0,airDash:false,jumping:false,crouch:false,speed:0});
  state.storey=0;
  state.trail.length=0;
  burst(p.x,p.y,L.color,6);
}
function touchCheckpoint(p,index,x,y,face) {
  if (state.visitedChecks.has(index) || Math.abs(p.x-x)>=17 || p.y<y-checkpointHeight+4 || p.y>=y+3) return;
  state.visitedChecks.add(index);
  state.checkFlash={index,time:state.t};
  const advances=state.checkRanks[index]>(state.checkRanks[state.cpIndex]??-1);
  if (advances) {
    state.cpIndex=index;
    state.cp={x,y,face};
    p.health=maxHealth;
  }
  saveCheckpoint();
  burst(x,y-32,"#ffebaa",10);
  notice(advances?"checkpoint":"checkpointMarked");
}
function rewardModule(index) {
  const id=state.level.id;
  const claimed=progress.rewardedModules[id]??(progress.rewardedModules[id]=[]);
  if (claimed.includes(index)) return 0;
  claimed.push(index);
  progress.details+=moduleDetails;
  return moduleDetails;
}
function moveHero(step) {
  const p=state.player,L=state.level;
  p.dashWait=Math.max(0,p.dashWait-step);
  p.dash=Math.max(0,p.dash-step);
  p.hit=Math.max(0,p.hit-step);
  p.shield=Math.max(0,p.shield-step);
  p.shotWait=Math.max(0,p.shotWait-step);
  const axis=Number(pressed("right"))-Number(pressed("left"));
  if (axis && !p.dash && p.hit<.17) p.face=axis;
  if (!p.dashWait && !p.hit && (!p.airDash || p.ground) && take("dash")) {
    p.dash=.16;
    p.dashWait=.83;
    p.airDash=!p.ground;
    p.vy=0;
    p.crouch=false;
    state.lastDash=0;
    burst(p.x,p.y-12,L.glow,7);
  }
  const oldX=p.x, oldY=p.y;
  p.crouch=p.ground && !p.dash && pressed("down");
  const target=(p.crouch?68:151)*axis;
  const surface=p.ground&&L.surfaces.find(({x,y,w})=>p.y===y&&p.x>=x&&p.x<x+w);
  const accel=(p.ground?surface?.kind==="ice"?290:1260:915)*step;
  if (p.dash) p.vx=305*p.face;
  else if (p.hit<.17) p.vx+=clamp(target-p.vx,-accel,accel);
  if (p.riding) p.x+=p.riding.x-p.riding.px;
  const beltSpeed=!p.dash && surface?.kind==="belt"?surface.speed:0;
  p.x=clamp(p.x+(p.vx+beltSpeed)*step,14,L.width-14);
  for (const [x,y,w,h] of L.crates) {
    const top=p.y-(p.crouch?crouchingHeight:standingHeight);
    if (p.y<=y+.5 || top>=y+h || !stoodOn(p,x,w)) continue;
    if (oldX+half<=x && p.x>oldX) p.x=x-half;
    if (oldX-half>=x+w && p.x<oldX) p.x=x+w+half;
  }
  if (p.riding && !stoodOn(p,p.riding.x,p.riding.w)) p.riding=null;
  if (p.riding) p.y=p.riding.y;
  p.coyote=p.ground?.10:Math.max(0,p.coyote-step);
  if (p.coyote && !p.dash && !p.hit && take("jump")) {
    p.vy=-344;
    p.ground=false;
    p.riding=null;
    p.coyote=0;
    p.crouch=false;
    p.jumping=true;
    burst(p.x,p.y,L.color,5);
  }
  if (!p.riding) {
    p.vy+=p.dash?145*step:946*step;
    const to=p.y+p.vy*step;
    const hit=p.vy>=0?support(p,oldY,to):null;
    if (hit) {
      if (p.vy>270) burst(p.x,hit.y,L.color,5);
      p.y=hit.y; p.vy=0; p.ground=true; p.riding=hit.ride;
    } else {
      p.y=to; p.ground=false;
    }
  }
  if (p.ground) {
    p.airDash=false;
    p.jumping=false;
    state.storey=floorIndex(L,p.y);
  }
  p.speed=Math.abs(p.x-oldX)/step;
  if (p.ground && p.speed>12) p.stride+=Math.abs(p.x-oldX);
  if (p.dash) {
    state.lastDash-=step;
    if (state.lastDash<=0) {
      state.trail.push({x:p.x,y:p.y,face:p.face,life:.16});
      state.lastDash=.034;
    }
  }
  if (p.y>L.voidY) {
    recoverBottom(p);
    return;
  }
  for (const [index,[x,y,face]] of L.checks.entries()) {
    touchCheckpoint(p,index,x,y,face);
  }
  for (const [index,[x,y]] of L.modules.entries()) {
    const reach = state.index===0 ? Math.abs(p.y-24-y)<25 : p.y>y-44&&p.y<y+32;
    if (!state.parts.has(index) && Math.abs(p.x-x)<18 && reach) {
      state.parts.add(index);
      const earned=rewardModule(index);
      saveCheckpoint();
      burst(x,y,"#c4ffe8",15);
      const status=state.parts.size===L.modules.length?"allModulesCollected":"moduleCollected";
      notice(status,2.6,{},earned);
    }
  }
  for (const trap of L.traps) {
    const [x,y,w,kind]=trap;
    if (trapPhase(L,trap,state.t)>0 && p.x+5>x && p.x-5<x+w &&
      p.y>y-trapHeight(kind) && p.y<y+3) damage(p.x<x+w/2?-1:1);
  }
  for (const machine of L.machines) {
    const {active,drop}=machineCycle(machine,state.t);
    if (!active || state.player!==p) continue;
    const {x,y,w,h}=machineBounds(machine,drop);
    const top=p.y-(p.crouch?crouchingHeight:standingHeight);
    if (p.x+5>x && p.x-5<x+w && p.y>y && top<y+h) damage(p.x<x+w/2?-1:1);
  }
  const [exitX,exitY]=L.exit;
  if (Math.abs(p.x-exitX)<17 && Math.abs(p.y-exitY)<9) {
    if (state.parts.size===L.modules.length) finished();
    else notice("gateNeedsModules",1.7);
  }
}
function trapPhase(level, trap, t) {
  const [period,on]=level.timing;
  return (t+trap[4])%period-(period-on);
}
function trapHeight(kind) { return kind==="arc"?47:31; }
function hitFraction(ax,ay,bx,by,x,y,w,h) {
  if (Math.max(ax,bx)<x || Math.min(ax,bx)>x+w || Math.max(ay,by)<y || Math.min(ay,by)>y+h) return Infinity;
  const dx=bx-ax, dy=by-ay;
  const x0=dx?(x-ax)/dx:-Infinity, x1=dx?(x+w-ax)/dx:Infinity;
  const y0=dy?(y-ay)/dy:-Infinity, y1=dy?(y+h-ay)/dy:Infinity;
  const enter=Math.max(0,Math.min(x0,x1),Math.min(y0,y1));
  const leave=Math.min(1,Math.max(x0,x1),Math.max(y0,y1));
  return enter<=leave?enter:Infinity;
}
function firstCover(x,y,toX,toY) {
  let hit=Infinity;
  for (const [left,top,w,h] of state.cover) hit=Math.min(hit,hitFraction(x,y,toX,toY,left,top,w,h));
  for (const m of state.movers) hit=Math.min(hit,hitFraction(x,y,toX,toY,m.x,m.y,m.w,8));
  return hit;
}
function guardAim(g,p,muzzle) {
  const face=Math.sign(p.x-g.x)||g.face;
  const x=g.x+24*face;
  const boosted=p.crouch||p.jumping;
  const boost=boosted?stanceBoost:1;
  const targetY=p.jumping?Math.min(muzzle-6,p.y-28):p.crouch?Math.max(muzzle+6,p.y-18):muzzle;
  const sight=(150+Math.min(46,12*state.index))*boost;
  if (state.storey!==g.storey || Math.hypot(p.x-g.x,targetY-muzzle)>sight ||
      (!boosted && (muzzle<p.y-standingHeight || muzzle>p.y)) || firstCover(x,muzzle,p.x,targetY)<1) return null;
  const angle=Math.atan2(targetY-muzzle,Math.max(8,Math.abs(p.x-g.x)-24));
  return {x,y:muzzle,face,angle,life:.76*boost,speed:151+Math.min(60,state.index*15)};
}
function fireGuard(g) {
  const {x,y,face,angle,life,speed}=g.aim;
  for (const spread of [-.024,0,.024]) {
    state.bolts.push({x,y,vx:Math.cos(angle+spread)*speed*face,vy:Math.sin(angle+spread)*speed,life});
  }
  g.aim=null;
  g.flash=.22;
  g.cool=state.level.timing[3];
  burst(x,y,"#ffca94",5);
}
function patrol(step) {
  for (const g of state.guards) {
    if (!g.hp) continue;
    const p=state.player;
    const dx=p.x-g.x, muzzle=g.y-39;
    g.flash=Math.max(0,g.flash-step);
    g.cool=Math.max(0,g.cool-step);
    if (Math.abs(dx)<12 && Math.abs(p.y-g.y)<19) damage(Math.sign(dx)||g.face);
    if (p!==state.player) continue;
    if (g.aim) {
      g.warm=Math.max(0,g.warm-step);
      if (!g.warm) fireGuard(g);
      continue;
    }
    if (g.flash) continue;
    const aim=guardAim(g,p,muzzle);
    g.alert=Boolean(aim);
    if (aim) {
      g.face=aim.face;
      if (!g.cool) {
        g.aim=aim;
        g.warm=state.level.timing[2];
      }
      continue;
    }
    const before=g.x;
    g.x=clamp(g.x+g.patrol*(28+state.index*5)*step,g.left,g.right);
    if (g.x===g.left || g.x===g.right) g.patrol*=-1;
    g.face=g.patrol;
    g.stride+=Math.abs(g.x-before);
  }
}
function fireBlaster() {
  const p=state.player, weapon=state.weapon;
  if (!weapon || !state.ammo || p.shotWait || p.hit || p.dash || !take("shoot")) return;
  const y=p.y-(p.crouch?20:34);
  state.bolts.push({x:p.x+8*p.face,y,vx:310*p.face,vy:0,life:weapon.range/310,hero:true,damage:weapon.damage,color:weapon.color});
  p.shotWait=weapon.interval;
  p.shotTime=state.t;
  p.shotFace=p.face;
  state.ammo--;
  saveCheckpoint();
  burst(p.x+24*p.face,y,weapon.color,5);
}
function moveBolt(bolt,step) {
  const travel=Math.min(step,bolt.life);
  const x=bolt.x+bolt.vx*travel, y=bolt.y+bolt.vy*travel;
  let hit=firstCover(bolt.x,bolt.y,x,y);
  if (bolt.hero) {
    let target=null;
    for (const g of state.guards) {
      if (!g.hp) continue;
      const fraction=hitFraction(bolt.x,bolt.y,x,y,g.x-11,g.y-44,22,44);
      if (fraction<hit) {hit=fraction;target=g;}
    }
    if (target) {
      target.hp=Math.max(0,target.hp-bolt.damage);
      if (!target.hp) {
        target.aim=null;
        target.warm=0;
        target.fall={started:state.t,direction:Math.sign(bolt.vx)||target.face};
      }
      saveCheckpoint();
      burst(target.x,y,bolt.color,target.hp?6:14);
    }
  } else {
    const p=state.player, h=p.crouch?crouchingHeight:standingHeight;
    const fraction=hitFraction(bolt.x,bolt.y,x,y,p.x-11,p.y-h,22,h);
    if (!p.dash && fraction<hit) {
      hit=fraction;
      damage(Math.sign(bolt.vx));
    }
  }
  bolt.x=x;
  bolt.y=y;
  bolt.life=hit<=1?0:bolt.life-travel;
}
function tick(stageStep) {
  state.t+=stageStep;
  for (const m of state.movers) moverTick(m);
  moveHero(stageStep);
  if (mode!=="play") return;
  fireBlaster();
  for (const bolt of state.bolts) moveBolt(bolt,stageStep);
  state.bolts=state.bolts.filter(b=>b.life>0);
  patrol(stageStep);
  for (const fx of state.fx) {
    fx.life-=stageStep;
    fx.x+=fx.vx*stageStep;
    fx.y+=fx.vy*stageStep;
    fx.vy+=48*stageStep;
  }
  for (const echo of state.trail) echo.life-=stageStep;
  state.fx=state.fx.filter(fx=>fx.life>0);
  state.trail=state.trail.filter(echo=>echo.life>0);
  for (const [action,left] of actions) actions.set(action,Math.max(0,left-stageStep));
  const cam=state.camera;
  const tx=cameraX(state), ty=cameraY(state);
  cam.x+=(tx-cam.x)*stageStep*6.2;
  cam.y+=(ty-cam.y)*stageStep*6.6;
  if (state.toast && state.t>state.toast.until) {
    state.toast=null;
    updateToast();
  }
}

$("start").onclick=()=>enterLevel(Math.max(0,nextChapter()));
$("levels").onclick=chooseLevel;
$("pause").onclick=togglePause;
$("shop-less").onclick=()=>adjustRounds(-1);
$("shop-more").onclick=()=>adjustRounds(1);
$("shop-buy").onclick=buyLoadout;
$("shop-skip").onclick=()=>{if(mode==="workshop") start(shop.index);};
$("shop-back").onclick=leaveWorkshop;
for (const button of document.querySelectorAll("[data-language]")) {
  button.onclick=()=>selectLanguage(button.dataset.language);
}
window.roboPause=()=>{if (mode==="play") togglePause();};
window.roboBack=()=>{
  if (mode==="menu") return false;
  if (mode==="play" || mode==="paused") togglePause();
  else if (mode==="workshop") leaveWorkshop();
  else showMenu();
  return true;
};
window.addEventListener("keydown",e=>{
  if (e.ctrlKey||e.metaKey||e.altKey) return;
  if (e.code==="Escape"&&!e.repeat) {window.roboBack(); return;}
  const action=binding[e.code];
  if (!action || mode!=="play" || (e.target.closest?.("button")&&e.code==="Space")) return;
  e.preventDefault();
  keys.add(e.code);
  if (!e.repeat) request(action);
});
window.addEventListener("keyup",e=>keys.delete(e.code));
window.addEventListener("blur",resetInput);
window.addEventListener("resize",syncViewport);
if (window.ResizeObserver) new ResizeObserver(syncViewport).observe(canvas);
document.addEventListener("visibilitychange",()=>{if(document.hidden) window.roboPause();});
for (const control of controls) {
  control.addEventListener("pointerdown",e=>{
    if (mode!=="play") return;
    e.preventDefault();
    control.setPointerCapture(e.pointerId);
    const action=control.dataset.control;
    pointers.set(e.pointerId,action);
    request(action);
    showHeld();
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) control.addEventListener(type,e=>{
    pointers.delete(e.pointerId);
    showHeld();
  });
}

let previous=performance.now(), debt=0;
function loop(now) {
  const frame=Math.min(.06,(now-previous)/1000);
  previous=now;
  if (mode==="play") {
    debt+=Math.max(0,frame);
    while (debt>=dt && mode==="play") { tick(dt); debt-=dt; }
    draw(state,trapPhase);
    updateHud();
  } else debt=0;
  requestAnimationFrame(loop);
}
updateLanguage();
showMenu();
requestAnimationFrame(loop);
