"use strict";

const canvas = document.getElementById("game");
if (matchMedia("(max-width: 520px) and (orientation: portrait)").matches) {
  canvas.width = 392;
  canvas.height = 238;
}
const ctx = canvas.getContext("2d", { alpha: false });
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const draw = createArt(ctx, WIDTH, HEIGHT);
const floorEl = document.getElementById("floor");
const moduleEl = document.getElementById("modules");
const energyEl = document.getElementById("energy");
const objective = document.getElementById("objective");
const complete = document.getElementById("complete");
const touchButtons = [...document.querySelectorAll("[data-control]")];
const actionKeys = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowDown: "down", KeyS: "down", ArrowUp: "jump", KeyW: "jump", Space: "jump",
  KeyJ: "shoot", KeyX: "shoot",
};
const pressed = new Set();
const pointers = new Map();
const halfWidth = 9;
const standingHeight = 43;
const crouchingHeight = 36;
const maxEnergy = 3;
const STEP = 1 / 120;
let state;
let jumpQueued = 0;

function held(action) {
  for (const code of pressed) if (actionKeys[code] === action) return true;
  return [...pointers.values()].includes(action);
}

function pressJump() {
  jumpQueued = .15;
}

function updateTouch() {
  for (const button of touchButtons) button.classList.toggle("held", held(button.dataset.control));
}

function liftY(lift, time) {
  const wait = 1.05, travel = 1.55;
  const phase = (time + lift.offset) % (2 * (wait + travel));
  if (phase < wait) return lift.lower;
  if (phase < wait + travel) return lift.lower + (lift.upper - lift.lower) * (phase - wait) / travel;
  if (phase < 2 * wait + travel) return lift.upper;
  return lift.upper + (lift.lower - lift.upper) * (phase - 2 * wait - travel) / travel;
}

function ventActive(vent) {
  return (state.time + vent.offset) % 3.3 > 2.35;
}

function freshPlayer(checkpoint) {
  return {
    x: checkpoint.x, y: checkpoint.y, vx: 0, vy: 0, ground: true, riding: null, coyote: .1,
    face: checkpoint.floor === 2 ? -1 : 1, stride: 0, crouchStride: 0, speed: 0,
    energy: maxEnergy, hit: 0,
    immunity: 0, shot: 0, crouch: false,
  };
}

function reset() {
  const spawn = LEVEL.spawn;
  state = {
    player: freshPlayer(spawn), camera: { x: 0, y: 192 }, checkpoint: spawn, time: 0,
    floor: spawn.floor, modules: new Set(), pulses: [], sparks: [], won: false, ventActive,
    lifts: LEVEL.lifts.map(lift => ({ ...lift, y: liftY(lift, 0), prevY: liftY(lift, 0) })),
    guards: LEVEL.guards.map((guard, i) => {
      const direction = i % 2 ? -1 : 1;
      return {
        ...guard, face: direction, patrol: direction, cool: .75 + i * .25,
        alive: true, hp: 2, windup: 0, recoil: 0, hit: 0, stride: 0, alert: false,
      };
    }),
    noticeUntil: 0,
  };
  jumpQueued = 0;
  complete.hidden = true;
  objective.textContent = "Собери 3 энергомодуля и доберись до шлюза.";
  updateHud();
}

function notice(message, seconds = 3) {
  objective.textContent = message;
  state.noticeUntil = state.time + seconds;
}

function updateHud() {
  const floor = LEVEL.floors[state.floor - 1];
  const label = "Этаж " + floor.number + " · " + floor.name;
  if (floorEl.textContent !== label) {
    floorEl.textContent = label;
    [...document.querySelector(".floor-lights").children].forEach((lamp, i) => lamp.classList.toggle("active", i === floor.number - 1));
  }
  const energy = "Энергия " + state.player.energy + " из 3";
  if (energyEl.getAttribute("aria-label") !== energy) {
    energyEl.setAttribute("aria-label", energy);
    [...energyEl.children].forEach((cell, i) => cell.classList.toggle("off", i >= state.player.energy));
  }
  const modules = state.modules.size + " / 3";
  if (moduleEl.textContent !== modules) {
    moduleEl.textContent = modules;
    moduleEl.setAttribute("aria-label", "Собрано " + state.modules.size + " из 3 модулей");
  }
}

function respawn() {
  const cp = state.checkpoint;
  state.player = freshPlayer(cp);
  state.player.immunity = .85;
  state.floor = cp.floor;
  state.pulses.length = 0;
  state.camera.x = Math.max(0, Math.min(LEVEL.width - WIDTH, cp.x - WIDTH / 2));
  state.camera.y = Math.max(5, Math.min(LEVEL.height - HEIGHT, cp.y - 209));
  notice(cp.floor === 1 ? "Возврат к входу." : "Возврат к контрольной точке.");
}

function burst(x, y, paint, count) {
  for (let i = 0; i < count; i++) {
    const direction = i * 2.399 + state.time;
    const speed = 22 + i % 3 * 20;
    state.sparks.push({
      x, y, vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed,
      life: .35 + i % 4 * .065, color: paint,
    });
  }
}

function damage(direction) {
  const p = state.player;
  if (p.immunity) return;
  p.energy -= 1;
  burst(p.x, p.y - 27, "#fec889", 14);
  if (!p.energy) {
    respawn();
    return;
  }
  p.immunity = 1.05;
  p.hit = .32;
  p.vx = direction * 97;
  p.vy = -135;
  p.ground = false;
  p.riding = null;
}

function threshold(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function overlaps(x, staticX, width) {
  return x + halfWidth > staticX && x - halfWidth < staticX + width;
}

function landing(p, oldFoot, nextFoot) {
  const surfaces = [];
  for (const floor of LEVEL.floors) {
    for (const [left, right] of floor.sections) {
      if (overlaps(p.x, left, right - left) && oldFoot <= floor.y + .55 && nextFoot >= floor.y) {
        surfaces.push({ y: floor.y, floor: floor.number });
      }
    }
  }
  for (const crate of LEVEL.crates) {
    if (overlaps(p.x, crate.x, crate.width) && oldFoot <= crate.y + .55 && nextFoot >= crate.y) {
      surfaces.push({ y: crate.y });
    }
  }
  for (const lift of state.lifts) {
    if (overlaps(p.x, lift.x, lift.width) && oldFoot <= lift.prevY + .9 && nextFoot >= lift.y) {
      surfaces.push({ y: lift.y, lift });
    }
  }
  return surfaces.sort((a, b) => a.y - b.y)[0];
}

function movePlayer(dt) {
  const p = state.player;
  const axis = Number(held("right")) - Number(held("left"));
  const oldFoot = p.y;
  p.immunity = Math.max(0, p.immunity - dt);
  p.hit = Math.max(0, p.hit - dt);
  p.shot = Math.max(0, p.shot - dt);
  p.crouch = held("down") && (p.ground || Boolean(p.riding));
  const top = p.y - (p.crouch ? crouchingHeight : standingHeight);
  const speed = (p.crouch ? 64 : 151) * axis;
  const acceleration = (p.ground || p.riding ? 1250 : 860) * dt;
  if (p.hit < .21) p.vx += threshold(speed - p.vx, -acceleration, acceleration);
  if (axis && p.hit < .21) p.face = axis;

  const oldX = p.x;
  p.x = threshold(p.x + p.vx * dt, 24, LEVEL.width - 28);
  for (const c of LEVEL.crates) {
    if (p.y <= c.y + .5 || top >= c.y + c.height || !overlaps(p.x, c.x, c.width)) continue;
    if (oldX + halfWidth <= c.x && p.vx > 0) p.x = c.x - halfWidth;
    else if (oldX - halfWidth >= c.x + c.width && p.vx < 0) p.x = c.x + c.width + halfWidth;
  }
  if (p.riding && !overlaps(p.x, p.riding.x, p.riding.width)) p.riding = null;
  if (p.riding) p.y = p.riding.y;

  if (p.ground || p.riding) p.coyote = .1;
  else p.coyote = Math.max(0, p.coyote - dt);

  if (jumpQueued > 0 && p.coyote > 0 && p.hit < .20) {
    p.vy = -330;
    p.ground = false;
    p.riding = null;
    p.coyote = 0;
    jumpQueued = 0;
    burst(p.x, p.y, "#99bab0", 5);
  }
  jumpQueued = Math.max(0, jumpQueued - dt);
  if (!p.riding) {
    p.vy += 942 * dt;
    const next = p.y + p.vy * dt;
    const support = p.vy >= 0 ? landing(p, oldFoot, next) : null;
    if (support) {
      p.y = support.y;
      p.vy = 0;
      p.ground = true;
      p.riding = support.lift || null;
      if (support.floor) state.floor = support.floor;
    } else {
      p.y = next;
      p.ground = false;
    }
  }
  if (p.riding) {
    if (Math.abs(p.y - p.riding.upper) < 1) state.floor = p.riding.upper === LEVEL.floors[2].y ? 3 : 2;
    if (Math.abs(p.y - p.riding.lower) < 1) state.floor = p.riding.lower === LEVEL.floors[1].y ? 2 : 1;
  }
  p.speed = Math.abs(p.x - oldX) / dt;
  if (p.ground && p.speed > 15) {
    if (p.crouch) p.crouchStride += Math.abs(p.x - oldX) / 7.5;
    else p.stride += dt;
  }
  if (p.y > 443 || p.y > state.checkpoint.y + 99) {
    respawn();
    return;
  }

  for (const cp of LEVEL.checkpoints) {
    if (cp.floor > state.checkpoint.floor && Math.abs(p.x - cp.x) < 19 && Math.abs(p.y - cp.y) < 8) {
      state.checkpoint = cp;
      p.energy = maxEnergy;
      burst(cp.x, cp.y - 15, "#92f1c9", 11);
      notice("Контрольная точка · " + LEVEL.floors[cp.floor - 1].name);
    }
  }
  for (const item of LEVEL.modules) {
    if (!state.modules.has(item.floor) && Math.abs(p.x - item.x) < 19 && Math.abs(p.y - 23 - item.y) < 24) {
      state.modules.add(item.floor);
      burst(item.x, item.y, "#aaffdf", 18);
      notice(state.modules.size === 3 ? "Все модули собраны. Шлюз открыт." : "Энергомодуль получен.");
    }
  }
  for (const vent of LEVEL.vents) {
    if (ventActive(vent) && Math.abs(p.x - vent.x) < 13 && p.y > vent.y - 33 && p.y <= vent.y + 2) {
      damage(p.x < vent.x ? -1 : 1);
    }
  }
  if (held("shoot") && p.shot <= 0 && p.hit < .17) {
    state.pulses.push({ x: p.x + p.face * 15, y: p.y - (p.crouch ? 22 : 32), vx: p.face * 352, life: 1.1, friendly: true });
    p.shot = .26;
  }
  if (Math.abs(p.x - LEVEL.exit.x) < 19 && Math.abs(p.y - LEVEL.exit.y) < 10) {
    if (state.modules.size === LEVEL.modules.length) {
      state.won = true;
      complete.hidden = false;
      objective.textContent = "Уровень пройден.";
      document.getElementById("replay").focus();
    } else {
      notice("Для шлюза нужны все три энергомодуля.", 2);
    }
  }
}

function crateBetween(left, right, height) {
  const low = Math.min(left, right);
  const high = Math.max(left, right);
  return LEVEL.crates.some(crate => crate.x < high && crate.x + crate.width > low &&
                          height > crate.y && height < crate.y + crate.height);
}

function moveGuards(dt) {
  const p = state.player;
  for (const guard of state.guards) {
    if (!guard.alive) continue;
    guard.cool = Math.max(0, guard.cool - dt);
    guard.recoil = Math.max(0, guard.recoil - dt);
    guard.hit = Math.max(0, guard.hit - dt);
    const horizontal = p.x - guard.x;
    const muzzleY = guard.y - 39;
    guard.alert = Math.abs(p.y - guard.y) < 19 && Math.abs(horizontal) < 154 &&
                  !crateBetween(guard.x, p.x, muzzleY);

    if (guard.alert) {
      const face = Math.sign(horizontal) || guard.face;
      if (Math.abs(horizontal) < 12) damage(face);
      if (!guard.recoil) guard.face = face;
      if (guard.windup > 0) {
        guard.windup = Math.max(0, guard.windup - dt);
        if (!guard.windup) {
          for (const drift of [-14, -3, 4]) {
            state.pulses.push({
              x: guard.x + guard.face * 24, y: muzzleY, vx: guard.face * 166,
              vy: drift, life: .72, friendly: false,
            });
          }
          burst(guard.x + guard.face * 26, muzzleY, "#ffbf83", 7);
          guard.cool = 1.65;
          guard.recoil = .28;
        }
      } else if (!guard.cool && !guard.hit && !guard.recoil) {
        guard.windup = .44;
      }
      continue;
    }

    if (guard.windup) {
      guard.windup = 0;
      guard.cool = .3;
    }
    if (guard.recoil || guard.hit) continue;
    const previousX = guard.x;
    guard.x += guard.patrol * 31 * dt;
    if (guard.x < guard.left || guard.x > guard.right) {
      guard.x = threshold(guard.x, guard.left, guard.right);
      guard.patrol *= -1;
    }
    guard.face = guard.patrol;
    guard.stride += Math.abs(guard.x - previousX);
  }
}

function movePulses(dt) {
  for (const pulse of state.pulses) {
    pulse.x += pulse.vx * dt;
    pulse.y += (pulse.vy || 0) * dt;
    pulse.life -= dt;
    const p = state.player;
    if (pulse.life <= 0) continue;
    const crate = LEVEL.crates.find(c => pulse.x > c.x && pulse.x < c.x + c.width && pulse.y > c.y && pulse.y < c.y + c.height);
    if (crate) {
      burst(pulse.x, pulse.y, "#d5ab79", 3);
      pulse.life = 0;
    } else if (pulse.friendly) {
      const guard = state.guards.find(g => g.alive && Math.abs(g.x - pulse.x) < 12 && pulse.y < g.y && pulse.y > g.y - 42);
      if (guard) {
        guard.hp -= 1;
        guard.alive = guard.hp > 0;
        guard.hit = .15;
        guard.windup = 0;
        guard.cool = Math.max(guard.cool, .28);
        pulse.life = 0;
        burst(guard.x, pulse.y, "#eac58b", guard.alive ? 7 : 13);
      }
    } else if (Math.abs(p.x - pulse.x) < halfWidth + 4 && pulse.y < p.y && pulse.y > p.y - (p.crouch ? crouchingHeight : standingHeight)) {
      pulse.life = 0;
      damage(Math.sign(pulse.vx));
    }
  }
  state.pulses = state.pulses.filter(pulse => pulse.life > 0);
}

function update(dt) {
  if (state.won) return;
  state.time += dt;
  for (const lift of state.lifts) {
    lift.prevY = lift.y;
    lift.y = liftY(lift, state.time);
  }
  movePlayer(dt);
  moveGuards(dt);
  movePulses(dt);
  for (const part of state.sparks) {
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    part.vy += 27 * dt;
    part.life -= dt;
  }
  state.sparks = state.sparks.filter(part => part.life > 0);
  const p = state.player;
  const targetX = threshold(p.x - WIDTH * .46 + p.face * 35, 0, LEVEL.width - WIDTH);
  const targetY = threshold(p.y - HEIGHT * .77, 0, LEVEL.height - HEIGHT);
  state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 5.4);
  state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 6.4);
  if (state.noticeUntil && state.time > state.noticeUntil) {
    state.noticeUntil = 0;
    objective.textContent = state.modules.size === 3 ? "Шлюз открыт. Выход на третьем этаже." : "Собери 3 энергомодуля и доберись до шлюза.";
  }
}

window.addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("button, a")) return;
  if (e.code === "KeyR" && !e.repeat) restartAndFocus();
  const action = actionKeys[e.code];
  if (!action) return;
  e.preventDefault();
  pressed.add(e.code);
  if (action === "jump" && !e.repeat) pressJump();
});
window.addEventListener("keyup", e => pressed.delete(e.code));
window.addEventListener("blur", () => {
  pressed.clear();
  pointers.clear();
  updateTouch();
});
for (const button of touchButtons) {
  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, button.dataset.control);
    if (button.dataset.control === "jump") pressJump();
    updateTouch();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(event, e => {
      pointers.delete(e.pointerId);
      updateTouch();
    });
  }
}
function restartAndFocus() {
  pressed.clear();
  pointers.clear();
  updateTouch();
  reset();
  document.activeElement.blur();
}
document.getElementById("restart").addEventListener("click", restartAndFocus);
document.getElementById("replay").addEventListener("click", restartAndFocus);

if (window.location.protocol === "file:") document.querySelector(".offline").hidden = true;

let previous = performance.now();
let debt = 0;
function tick(now) {
  debt += Math.min(.05, (now - previous) / 1000);
  previous = now;
  while (debt >= STEP) {
    update(STEP);
    debt -= STEP;
  }
  draw(state);
  updateHud();
  requestAnimationFrame(tick);
}
reset();
requestAnimationFrame(tick);
