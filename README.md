# Раскрой — макеты для лазерной резки фанеры

Программа строит готовые макеты для лазерного станка: коробки, шкатулки, подставки, органайзеры,
ёлочные игрушки и лампы. На выходе — раскладка на листы A4 с шипами «ласточкин хвост»,
пазами под толщину фанеры и пронумерованными деталями.

![Раскладка шкатулки](docs/screenshots/01-shkatulka-raskladka.png)

## Модели

`phone-stand`, `tablet-stand`, `headphone-stand`, `pen-organizer`, `casket`, `key-holder`,
`photo-frame`, `tree-puzzle`, `house-lamp`, `dino`.

## Быстрый просмотр

```bash
node tools/dev-preview.mjs casket            # SVG + PNG в .cache/preview/
node tools/dev-preview.mjs house-lamp --thickness=4
```

## Сборка интерфейса

```bash
npm ci
npm run build      # dist/index.html — всё в одном файле + dist/app/ для Electron
```

## Структура

```
src/models/     модели изделий (коробки, подставки, игрушки)
src/core/       геометрия: контуры, пазы, шипы, смещения
src/cut/        раскладка деталей на листе
src/convert/    конвертер SVG/DXF
electron/       оболочка приложения
tools/          сборка, превью, упаковка, иконки
docs/           описание и скриншоты
```

## Состояние

Модели и геометрия готовы, интерфейс (`src/ui`) — в работе.
Сборка интерфейса появится вместе с ним.

## Лицензия

MIT — см. [LICENSE](LICENSE).

> Проверка синхронизации: эта строка добавлена на GitHub.
