"use strict";

const guardHealth = 20;
const startingDetails = 36;
const moduleDetails = 6;
const clearDetails = index => 24+index*4;
const workshopAvailable = index => index>=2;

// Range is measured from the projectile's spawn. Capacity is the limit for one level.
const WEAPONS = [
  ["01-iskra",    "Искра", "Spark", 4,.19,153,10, 8, 1,"#ffba80"],
  ["02-klepka",   "Клёпка", "Rivet", 4,.18,137,15,12, 2,"#ff9b9d"],
  ["03-strizh",   "Стриж", "Swift", 5,.24,172, 8,14, 3,"#90ffde"],
  ["04-duga",     "Дуга", "Arc", 5,.43,183,12,16, 4,"#e4bcff"],
  ["05-impuls",   "Импульс", "Pulse", 10,.27,211, 6,24, 8,"#94fff0"],
  ["06-quartz",   "Кварц", "Quartz", 10,.36,250, 5,29,12,"#a4ffe2"],
  ["07-shov",     "Шов", "Seam", 7,.21,158, 9,19, 5,"#a4beff"],
  ["08-zhuk",     "Жук", "Beetle", 7,.19,118, 6,26, 7,"#ffda89"],
  ["09-rezonans", "Резонанс", "Resonance", 10,.32,225, 7,28, 9,"#e4b2ff"],
  ["10-kasseta",  "Кассета", "Cassette", 10,.28,174, 8,30,10,"#e2ff94"],
  ["11-prizma",   "Призма", "Prism", 12,.43,262, 6,37,14,"#ffafd9"],
  ["12-vikhr",    "Вихрь", "Vortex", 7,.16,115,10,23, 6,"#acbcff"],
  ["13-mayak",    "Маяк", "Beacon", 15,.56,302, 5,44,15,"#ffd393"],
  ["14-kremen",   "Кремень", "Flint", 20,.68,118, 3,56,17,"#ffb286"],
  ["15-kontur",   "Контур", "Contour", 11,.25,197, 7,35,13,"#98ffde"],
  ["16-shtorm",   "Шторм", "Storm", 10,.22,149, 8,32,11,"#ffbc7f"],
  ["17-zenit",    "Зенит", "Zenith", 20,.93,335, 2,82,20,"#b7dbff"],
  ["18-koronka",  "Коронка", "Crown", 20,.84,102, 4,62,18,"#e5ff94"],
  ["19-gran",     "Грань", "Edge", 15,.48,273, 6,48,16,"#f0b6ff"],
  ["20-rubezh",   "Рубеж", "Frontier", 20,.99,290, 3,72,19,"#ffd18c"],
].map(([id,name,nameEn,damage,interval,range,capacity,price,roundPrice,color],index)=>({
  id,name,nameEn,damage,interval,range,capacity,price,roundPrice,color,index,
  hits:Math.ceil(guardHealth/damage),
}));

const byWeaponId = new Map(WEAPONS.map(weapon=>[weapon.id,weapon]));
const weaponPreview = weapon => "assets/weapons/"+weapon.id+".png";
const workshopOrder = [...WEAPONS].sort((a,b)=>a.roundPrice-b.roundPrice);
