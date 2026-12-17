"use strict";

const FOUNDRY = {
  width: 1472,
  height: 472,
  floors: [
    { number: 1, y: 406, name: "Литейная", color: "#e49b56", sections: [[32, 450], [506, 927], [981, 1440]] },
    { number: 2, y: 276, name: "Насосная", color: "#69c8c7", sections: [[32, 460], [511, 897], [952, 1376]] },
    { number: 3, y: 146, name: "Диспетчерская", color: "#a5a8ed", sections: [[104, 603], [657, 1030], [1084, 1440]] },
  ],
  spawn: { x: 82, y: 406, floor: 1 },
  lifts: [
    { x: 1368, width: 72, lower: 406, upper: 276, offset: 0 },
    { x: 32, width: 80, lower: 276, upper: 146, offset: 0.65 },
  ],
  crates: [
    { x: 276, y: 384, width: 25, height: 22 },
    { x: 833, y: 388, width: 27, height: 18 },
    { x: 1176, y: 382, width: 29, height: 24 },
    { x: 1115, y: 254, width: 25, height: 22 },
    { x: 762, y: 258, width: 27, height: 18 },
    { x: 246, y: 256, width: 26, height: 20 },
    { x: 348, y: 124, width: 25, height: 22 },
    { x: 885, y: 124, width: 27, height: 22 },
  ],
  modules: [
    { x: 670, y: 382, floor: 1 },
    { x: 617, y: 252, floor: 2 },
    { x: 1153, y: 122, floor: 3 },
  ],
  checkpoints: [
    { x: 1329, y: 276, floor: 2 },
    { x: 144, y: 146, floor: 3 },
  ],
  guards: [
    { x: 1060, y: 406, left: 1016, right: 1135 },
    { x: 793, y: 276, left: 798, right: 857 },
    { x: 940, y: 146, left: 930, right: 993 },
  ],
  vents: [
    { x: 346, y: 406, offset: 0.1 },
    { x: 566, y: 276, offset: 1.0 },
    { x: 493, y: 146, offset: 1.9 },
  ],
  exit: { x: 1388, y: 146 },
};
