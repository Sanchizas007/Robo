"use strict";

function createArt(ctx, screenWidth, screenHeight) {
  const robot = new Image();
  robot.src = "assets/robot.png";
  const security = new Image();
  security.src = "assets/guard.png";
  const backdrop = new Image();
  backdrop.src = "assets/foundry.webp";
  const color = {
    dark: "#101c27", beam: "#273b48", seam: "#172933", line: "#455965",
    metal: "#354a57", rim: "#879a9c", warm: "#f5ae62", cyan: "#7be4dc", ink: "#111822",
  };

  function box(x, y, width, height, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }

  function stripe(x, y, width, height, accent) {
    box(x, y, width, height, "#283137");
    for (let step = 0; step < width; step += 10) {
      for (let row = 0; row < height; row++) {
        const offset = step + row;
        if (offset < width) box(x + offset, y + row, Math.min(4, width - offset), 1, accent);
      }
    }
  }

  function text(value, x, y, size, paint) {
    ctx.font = "bold " + size + "px monospace";
    ctx.fillStyle = paint;
    ctx.fillText(value, x, y);
  }

  function background(state) {
    const { camera, time } = state;
    box(0, 0, screenWidth, screenHeight, "#152531");
    if (backdrop.complete && backdrop.naturalWidth) {
      const layerWidth = 700;
      const drift = Math.floor(camera.x * .27) % layerWidth;
      const y = Math.round(-18 - camera.y * .16);
      ctx.imageSmoothingEnabled = false;
      for (let x = -drift; x < screenWidth; x += layerWidth) {
        ctx.drawImage(backdrop, x, y, layerWidth, 350);
      }
      box(0, 0, screenWidth, screenHeight, "#111c2c59");
    }
    const beams = Math.floor(camera.x * .60) % 126;
    for (let x = -beams; x < screenWidth; x += 126) {
      box(x, 0, 8, screenHeight, "#1a2c358d");
      box(x + 8, 0, 2, screenHeight, "#59646b50");
      for (let y = (Math.floor(-camera.y * .75) % 49); y < screenHeight; y += 49) {
        box(x + 2, y + 19, 4, 2, "#63778366");
      }
    }
    for (let n = 0; n < 30; n++) {
      const x = ((n * 71 + time * (3 + n % 4) - camera.x * .35) % screenWidth + screenWidth) % screenWidth;
      const y = ((n * 33 - time * (2 + n % 3) - camera.y * .5) % screenHeight + screenHeight) % screenHeight;
      box(x, y, 1, n % 4 === 0 ? 2 : 1, n % 5 ? "#6a9b9c66" : "#b99a7288");
    }
  }

  function pipe(left, right, y, accent) {
    box(left, y, right - left, 11, "#13212b");
    box(left, y + 1, right - left, 2, "#405360");
    box(left, y + 4, right - left, 3, "#293d4a");
    box(left, y + 6, right - left, 1, accent + "6a");
    for (let x = left + 17; x < right; x += 77) {
      box(x, y - 2, 5, 14, "#1c2d37");
      box(x + 1, y - 1, 2, 12, "#53636b");
    }
  }

  function wallProps(floor, camera, time) {
    const top = floor.y - 124;
    pipe(10, LEVEL.width - 10, top + 17, floor.color);
    for (let x = 192; x < LEVEL.width; x += 224) {
      if (x < camera.x - 155 || x > camera.x + screenWidth + 10) continue;
      box(x, top + 24, 92, 74, "#151f2a95");
      box(x, top + 24, 92, 2, "#5b72766c");
      box(x + 3, top + 29, 85, 61, "#213641c9");
      for (let j = 0; j < 5; j++) {
        box(x + 10, top + 38 + j * 9, 71, 4, "#162732");
        box(x + 11, top + 39 + j * 9, 70, 1, "#455b61");
      }
      const lamp = x + 20;
      box(lamp - 6, top + 3, 41, 14, floor.color + "18");
      box(lamp - 2, top + 4, 33, 9, floor.color + "29");
      box(lamp, top + 6, 28, 4, floor.color);
      box(lamp + 4, top + 6, 17, 1, "#e1f4df");
      box(x + 74, top + 81, 3, 2, Math.sin(time * 3 + x) > -.6 ? floor.color : "#4b5961");
    }
    const labelX = floor.number === 2 ? 1261 : 115;
    box(labelX, top + 49, 46, 27, "#1b2e38");
    box(labelX, top + 49, 46, 2, floor.color + "8d");
    text("0" + floor.number, labelX + 10, top + 69, 19, floor.color);
  }

  function floors(camera, time) {
    for (const floor of LEVEL.floors) {
      wallProps(floor, camera, time);
      for (const [left, right] of floor.sections) {
        if (right < camera.x - 24 || left > camera.x + screenWidth + 24) continue;
        box(left, floor.y, right - left, 23, color.dark);
        box(left, floor.y, right - left, 1, "#bed0cb");
        box(left, floor.y + 1, right - left, 3, color.rim);
        box(left, floor.y + 4, right - left, 13, color.metal);
        box(left, floor.y + 16, right - left, 2, "#52636b");
        box(left, floor.y + 18, right - left, 3, "#182d38");
        for (let x = left + 3; x < right - 4; x += 24) {
          box(x, floor.y + 5, Math.min(20, right - x - 1), 9, "#273b47");
          box(x + 1, floor.y + 6, 2, 2, "#758787");
          box(x + 6, floor.y + 10, 12, 1, "#56717b");
          box(x + 14, floor.y + 12, 4, 1, "#172933");
        }
        for (let x = left + 47; x < right - 42; x += 97) {
          box(x, floor.y + 6, 14, 4, "#182c35");
          box(x + 2, floor.y + 7, 10, 1, floor.color + "ad");
          box(x + 3, floor.y + 22, 7, 21, "#1b2d38");
          box(x + 4, floor.y + 23, 1, 17, "#425561");
        }
        stripe(left, floor.y + 3, 16, 4, floor.color);
        stripe(right - 16, floor.y + 3, 16, 4, floor.color);
      }
    }

    box(0, 435, LEVEL.width, 36, "#101d29");
    const level = 441;
    box(0, level + 5, LEVEL.width, 5, "#77442f");
    box(0, level + 10, LEVEL.width, 5, "#563c30");
    for (let x = Math.floor(camera.x / 11) * 11; x < camera.x + screenWidth + 14; x += 11) {
      const height = Math.round(2 + Math.sin(x * .09 + time * 5) * 2);
      box(x, level + height, 12, 2, "#ec9850");
      box(x + 2, level + height + 2, 6, 1, "#f7c17a");
    }
  }

  function liftTracks(lifts) {
    for (const lift of lifts) {
      for (const x of [lift.x + 5, lift.x + lift.width - 8]) {
        box(x, lift.upper - 33, 5, lift.lower - lift.upper + 56, "#1c2f3a");
        box(x + 2, lift.upper - 32, 1, lift.lower - lift.upper + 51, "#7f8990");
        for (let y = lift.upper - 30; y < lift.lower + 20; y += 16) box(x - 1, y, 7, 2, "#455865");
      }
      box(lift.x + 14, lift.upper - 42, lift.width - 28, 15, "#253640");
      box(lift.x + 19, lift.upper - 37, 4, 3, "#f4a655");
      text("LIFT", lift.x + 25, lift.upper - 31, 7, "#d7dfcd");
    }
  }

  function platforms(lifts) {
    for (const lift of lifts) {
      const y = Math.round(lift.y);
      box(lift.x, y, lift.width, 2, "#c8dbcb");
      stripe(lift.x, y + 2, lift.width, 5, "#e7a456");
      box(lift.x, y + 7, lift.width, 5, "#364b52");
      box(lift.x + 8, y + 10, lift.width - 16, 3, "#5d7472");
      box(lift.x + 4, y + 8, 5, 2, "#8ef3ca");
      box(lift.x + lift.width - 9, y + 8, 5, 2, "#8ef3ca");
    }
  }

  function crate(item) {
    const { x, y, width, height } = item;
    box(x, y, width, height, "#131f28");
    box(x + 2, y + 1, width - 4, height - 3, "#52616b");
    box(x + 4, y + 3, width - 8, height - 6, "#384d59");
    box(x + 2, y + 1, width - 4, 2, "#9ca9a6");
    box(x + 4, y + 5, width - 8, 2, "#758681");
    box(x + 4, y + height - 6, width - 8, 2, "#273b43");
    for (let i = 0; i < height - 11; i++) box(x + i + 6, y + 8 + i, 3, 1, "#748b90");
    stripe(x + width - 12, y + height - 7, 8, 3, "#e2a15a");
  }

  function module(item, time) {
    const x = Math.round(item.x);
    const y = Math.round(item.y + Math.sin(time * 4 + item.x) * 3);
    box(x - 13, y - 13, 26, 26, "#68ddce16");
    box(x - 9, y - 9, 18, 18, "#74f8dc25");
    box(x - 3, y - 8, 6, 16, "#2d837e");
    box(x - 6, y - 5, 12, 10, "#85e9d4");
    box(x - 4, y - 7, 8, 14, "#b6fff0");
    box(x - 2, y - 5, 3, 5, "#f0fff7");
    box(x - 4, y + 7, 8, 1, "#153a43");
  }

  function checkpoint(item, active) {
    const x = item.x - 5; const y = item.y;
    box(x, y - 23, 10, 22, "#334951");
    box(x + 2, y - 21, 6, 18, "#5c737a");
    box(x + 2, y - 20, 6, 7, active ? "#9df4d2" : "#536568");
    box(x - 4, y - 3, 18, 3, "#76918c");
  }

  function steam(item, time, isActive) {
    box(item.x - 7, item.y - 4, 14, 4, "#263743");
    stripe(item.x - 6, item.y - 5, 12, 2, "#e5a964");
    const strength = isActive ? 24 : 4;
    for (let i = 0; i < strength; i++) {
      const life = ((i * 11 + time * 57) % 42) / 42;
      const spread = (3 + life * 8) * Math.sin(i * 1.89);
      const x = item.x + spread;
      const y = item.y - 6 - life * (isActive ? 40 : 12);
      box(x, y, life < .6 ? 2 : 3, 2, life < .4 ? "#d5f5e4ae" : "#82bfb99b");
    }
  }

  function door(exit, ready, time) {
    const x = exit.x - 24, y = exit.y - 66;
    box(x - 5, y - 5, 58, 71, "#141f28");
    box(x - 3, y - 4, 54, 70, "#445760");
    box(x, y, 48, 66, "#202f36");
    box(x + 4, y + 7, 40, 59, ready ? "#24565b" : "#2b414d");
    box(x + 6, y + 10, 36, 56, ready ? "#67d4ba" : "#3a505c");
    box(x + 10, y + 12, 28, 54, ready ? "#2f645e" : "#415963");
    box(x + 23, y + 10, 2, 55, ready ? "#9af5d6" : "#1a2831");
    for (let n = 0; n < 3; n++) {
      box(x + 12 + n * 9, y - 1, 5, 4, ready ? "#a1f7de" : "#e89b55");
    }
    stripe(x - 3, y + 60, 54, 5, ready ? "#85cba8" : "#dd9d5c");
    if (ready) box(x - 8, y + 6, 64, 60, Math.sin(time * 5) > 0 ? "#73f3bb22" : "#73f3bb13");
  }

  function guard(item, time) {
    let frame = Math.floor(item.stride / 5) % 6;
    if (!item.alive) frame = 10;
    else if (item.hit > 0) frame = 9;
    else if (item.recoil > .19) frame = 7;
    else if (item.recoil > 0) frame = 8;
    else if (item.windup > 0 || item.alert) frame = 6;
    if (security.complete && security.naturalWidth) {
      ctx.save();
      ctx.translate(Math.round(item.x), item.y);
      ctx.scale(item.face, 1);
      ctx.drawImage(security, (frame % 6) * 56, Math.floor(frame / 6) * 56, 56, 56,
                    -22, -50, 56, 56);
      ctx.restore();
    }
    if (item.alive && item.windup > 0) {
      const lit = item.windup < .17 || Math.sin(time * 24) > 0;
      if (lit) {
        box(item.x - 3, item.y - 53, 6, 7, "#f8a76b39");
        box(item.x, item.y - 51, 1, 3, "#ffd5a2");
        box(item.x, item.y - 47, 1, 1, "#ffe8b5");
      }
    }
  }

  function player(state) {
    const p = state.player;
    const moving = p.speed > 15;
    let frame = 0;
    if (p.hit > 0) frame = 17 + Math.min(3, Math.floor((.32 - p.hit) * 14));
    else if (!p.ground && !p.riding) frame = 9 + Math.max(0, Math.min(7, Math.floor(3.5 + p.vy / 81)));
    else if (p.crouch) frame = moving ? 24 + Math.floor(p.crouchStride) % 8 : 21;
    else if (p.shot > .15) frame = 22 + Number(p.shot > .205);
    else if (moving) frame = 1 + Math.floor(p.stride * 13) % 8;
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(p.face, 1);
    if (robot.complete && robot.naturalWidth) {
      ctx.drawImage(robot, (frame % 8) * 64, Math.floor(frame / 8) * 64, 64, 64, -32, -58, 64, 64);
    } else {
      box(-9, -44, 18, 44, "#9bb3b1");
      box(0, -37, 12, 4, "#8efce9");
    }
    ctx.restore();
  }

  return function draw(state) {
    const { camera, time } = state;
    ctx.imageSmoothingEnabled = false;
    background(state);
    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
    liftTracks(state.lifts);
    floors(camera, time);
    door(LEVEL.exit, state.modules.size === LEVEL.modules.length, time);
    for (const item of LEVEL.crates) crate(item);
    for (const item of LEVEL.checkpoints) checkpoint(item, state.checkpoint.floor >= item.floor);
    for (const item of LEVEL.vents) steam(item, time, state.ventActive(item));
    platforms(state.lifts);
    for (const item of LEVEL.modules) if (!state.modules.has(item.floor)) module(item, time);
    for (const item of state.guards) guard(item, time);
    for (const pulse of state.pulses) {
      box(pulse.x - 7, pulse.y - 3, 14, 6, pulse.friendly ? "#72f2da38" : "#f8a26c4f");
      box(pulse.x - 4, pulse.y - 1, 9, 2, pulse.friendly ? "#a8ffef" : "#ffbc78");
    }
    for (const mote of state.sparks) box(mote.x, mote.y, mote.life > .22 ? 2 : 1, 2, mote.color);
    player(state);
    ctx.restore();
  };
}
