# Robo

Пиксельный 2D-платформер про робота в промышленном комплексе. В первом уровне «Литейный цех» нужно пройти три этажа, собрать энергомодули и открыть выход. Этажи соединяют подъёмники, а коридоры патрулирует охрана.

![Робот и патрульный в Литейном цехе](docs/foundry.png)

## Как запустить

Скачай [офлайн-сборку](level/industrial-level.zip?raw=1), распакуй архив и открой `index.html` в браузере. Из полного репозитория можно открыть `level/index.html`. Для запуска игры достаточно браузера.

| Действие | Клавиши |
| --- | --- |
| Движение | **A / D** или **← / →** |
| Прыжок | **Пробел** |
| Присед | **S** или **↓** |
| Ходьба в присяде | Удерживать **S** и направление |
| Импульс | **J** или **X** |

На телефоне используй кнопки под игровым полем.

## Файлы проекта

- [Уровень и размещение объектов](level/level.js) · [игровая логика](level/game.js) · [отрисовка](level/art.js)
- [Атлас робота](level/assets/robot.png) · [атлас охраны](level/assets/guard.png) · [фон комплекса](level/assets/foundry.webp)
- [Blender-проект](animations/robot-animations.blend) с семью Actions, включая ходьбу в присяде. Текстуры встроены. Проект создан в Blender 4.3.2.
- [Концепт робота](robot-concept.png) · [слои OpenRaster](robot-concept-layers.ora) · [игровой спрайт](robot-100x128.png)

## Пересборка спрайтов и Blender-проекта

Для пересборки нужны Blender 4.3 и Python с Pillow. Запускай команды из корня репозитория.

```sh
python3 tools/blender/prepare_art.py
blender -b --python-exit-code 1 --python tools/blender/make_blender.py
python3 tools/blender/preview.py --export animations
python3 tools/game/export_robot.py
python3 tools/game/export_guard.py
```

Пересобранный `.blend` сохраняется в `tools/blender/`. Готовая версия для открытия и скачивания лежит в `animations/`.

## Авторские права

© 2026 Sanchizas007. Все права защищены. [Уведомление об авторских правах](COPYRIGHT.md).
