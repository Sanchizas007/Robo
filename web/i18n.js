"use strict";

// Each entry contains the Russian and English text, in that order.
const translations = {
  language:["Язык","Language"],
  mainMenu:["Главное меню","Main menu"],
  subtitle:["Платформер · 10 уровней","Platformer · 10 levels"],
  start:["Начать","Start"],
  resume:["Продолжить","Continue"],
  chooseLevel:["Выбор уровня","Level select"],
  allLevelsOpen:["Все уровни доступны со старта.","All levels are available from the start."],
  levelFloors:["{count} эт.","{count} floors"],
  cleared:["Пройден","Cleared"],
  open:["Открыт","Unlocked"],
  back:["Назад","Back"],
  paused:["Пауза","Paused"],
  pause:["Пауза","Pause"],
  restartLevel:["Начать уровень заново","Restart level"],
  nextLevel:["Следующий уровень","Next level"],
  escaped:["Побег завершён","Escape complete"],
  gateOpen:["Шлюз открыт","Airlock open"],
  campaignCleared:["Все {count} уровней пройдены.","All {count} levels cleared."],
  levelCleared:["Уровень «{name}» пройден.","{name} cleared."],
  clearReward:[" +{parts} деталей за первое прохождение."," +{parts} parts for your first clear."],

  parts:["Детали","Parts"],
  wallet:["Игровая валюта","Parts balance"],
  playScreen:["Игровой экран","Game screen"],
  gameCanvas:["Игровой уровень Robo","Robo level"],
  floor:["Этаж {current}/{total}","Floor {current}/{total}"],
  energy:["Энергия {current} из {total}","Energy {current} of {total}"],
  powerModules:["Энергомодули","Power modules"],
  foundryObjective:["Собери по энергомодулю на каждом этаже.","Collect one power module on each floor."],
  objective:["Поднимись через {floors} этажей и собери энергомодули.","Climb all {floors} floors and collect the power modules."],
  resumeCheckpoint:["Продолжение с контрольной точки","Resuming from checkpoint"],
  respawnEntry:["Возврат к входу","Back at the entrance"],
  respawnCheckpoint:["Возврат к контрольной точке","Back at the checkpoint"],
  checkpoint:["Контрольная точка","Checkpoint"],
  checkpointMarked:["Контрольная точка отмечена","Checkpoint marked"],
  moduleCollected:["Энергомодуль получен","Power module collected"],
  allModulesCollected:["Все модули собраны. Найди шлюз.","All modules collected. Find the airlock."],
  moduleReward:[" · +{parts} деталей"," · +{parts} parts"],
  gateNeedsModules:["Шлюзу нужны все энергомодули.","Collect all power modules to open the airlock."],
  lift:["ЛИФТ","LIFT"],

  touchControls:["Сенсорное управление","Touch controls"],
  movement:["Движение","Movement"],
  actions:["Действия","Actions"],
  left:["Влево","Left"],
  right:["Вправо","Right"],
  crouch:["Присяд","Crouch"],
  crouchAction:["Присесть","Crouch"],
  shoot:["Выстрел","Fire"],
  shootAction:["Выстрелить","Fire"],
  dash:["Рывок","Dash"],
  jump:["Прыжок","Jump"],
  keyboard:["A / D движение　·　S присед　·　Пробел прыжок　·　Shift рывок","A / D move　·　S crouch　·　Space jump　·　Shift dash"],
  keyboardShoot:["　·　J выстрел","　·　J fire"],

  workshop:["Мастерская","Workshop"],
  workshopLevel:["{number}. {name} · Оружие на один уровень","{number}. {name} · Loadout for one level"],
  weapons:["Оружие","Weapons"],
  weaponListing:["{hits} поп. · {price} за заряд","{hits} · {price}/shot"],
  hitsOne:["{count}","{count} hit"],
  hitsMany:["{count}","{count} hits"],
  weaponStats:["{hits} поп. по охраннику · {range} px · {interval} с между выстрелами","{hits} per guard · {range} px · {interval} s between shots"],
  weaponOwned:["Оружие взято","Weapon equipped"],
  weaponPrice:["Оружие {price}","Weapon {price}"],
  workshopPrices:["{weapon} · Заряд {price} · Боезапас {ammo}/{capacity}","{weapon} · Per shot {price} · Ammo {ammo}/{capacity}"],
  buyRounds:["Купить зарядов","Ammo to buy"],
  fewerRounds:["На один заряд меньше","One fewer round"],
  moreRounds:["На один заряд больше","One more round"],
  morePartsNeeded:["Не хватает деталей · {count}","Parts short · {count}"],
  loadoutEquipped:["На этом уровне выбрано «{name}».","{name} is equipped for this level."],
  partsLeft:["После покупки останется {count}","Balance after purchase · {count}"],
  buyFor:["Купить за {price} и начать","Buy for {price} and start"],
  buyAndStart:["Купить и начать","Buy and start"],
  enterUnarmed:["Войти без оружия","Enter unarmed"],
};

const languageKey = "robo-language";
let language = "ru";
try {
  if (localStorage.getItem(languageKey)==="en") language="en";
} catch (_) {}

function t(key, values) {
  const message=translations[key][language==="en"?1:0];
  return values?message.replace(/\{(\w+)\}/g, (_,name)=>values[name]):message;
}
const localizedName = item => language==="en"?item.nameEn:item.name;

function updateLanguage() {
  document.documentElement.lang=language;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent=t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll("[data-i18n-label]")) {
    element.setAttribute("aria-label",t(element.dataset.i18nLabel));
  }
  for (const button of document.querySelectorAll("[data-language]")) {
    button.setAttribute("aria-pressed",String(button.dataset.language===language));
  }
}
