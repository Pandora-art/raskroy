// Одна команда — все готовые файлы: интерфейс, приложения macOS (Apple Silicon и Intel), Windows и HTML для браузера.
//   node tools/release.mjs                 — всё
//   node tools/release.mjs --skip-mac --skip-win
//
// Результат в папке release/:
//   Раскрой.app                      — приложение для Mac с Apple Silicon (запускать сразу)
//   Раскрой.app (Intel)              — то же для Mac на Intel
//   Raskroy-macOS-AppleSilicon.dmg   — для установки на Mac (перетащить в «Программы»)
//   Raskroy-macOS-Intel.dmg          — то же для Intel
//   Raskroy-Windows-x64.zip          — для Windows (распаковать и запустить Raskroy.exe)
//   Raskroy-Browser.html             — один файл для любого браузера (работает офлайн, без установки)
//   ЧИТАЙ-МЕНЯ.txt                    — короткая инструкция для человека

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, APP_NAME, APP_TITLE, YEAR, log, layout, readPkg, fmtSize } from './pack-common.mjs';

const README_TEXT = `РАСКРОЙ — макеты для лазерной резки фанеры
================================================

Бесплатная программа. Работает без интернета. Настройки и избранное хранятся только на вашем компьютере.

ЧТО ВЫБРАТЬ
-----------
Для Mac (Apple Silicon — M1/M2/M3/M4, 2020 года и новее):
    Raskroy-macOS-AppleSilicon.dmg
Для Mac на процессоре Intel (примерно до 2020 года):
    Raskroy-macOS-Intel.dmg
Для Windows 10/11 (64-бит):
    Raskroy-Windows-x64-setup.exe    — установщик (рекомендуется)
    Raskroy-Windows-x64-portable.exe — один файл, без установки
    Raskroy-Windows-x64.zip          — папка с Raskroy.exe
Если не хочется ничего устанавливать:
    Raskroy-Browser.html  (двойной щелчок — откроется в браузере, работает без интернета)

КАК УСТАНОВИТЬ НА MAC
---------------------
1. Откройте файл .dmg двойным щелчком.
2. Перетащите значок «Раскрой» в папку «Программы» (Applications).
3. Первый запуск: в «Программах» щёлкните по «Раскрою» ПРАВОЙ кнопкой мыши → «Открыть» → в появившемся окне ещё раз «Открыть».
   (Программа не подписана платным сертификатом Apple, поэтому обычный двойной щелчок macOS блокирует — это нормально.)
4. Если macOS пишет «приложение повреждено»: откройте «Терминал» и выполните одну команду:
       xattr -cr /Applications/Раскрой.app
   После этого запускайте как обычно.

КАК ЗАПУСТИТЬ НА WINDOWS
------------------------
1. Распакуйте архив ЦЕЛИКОМ в папку (например, на рабочий стол). Не запускайте из архива.
2. Откройте папку Raskroy и запустите Raskroy.exe.
3. Если появится окно «Система Windows защитила ваш компьютер»: «Подробнее» → «Выполнить в любом случае».

КАК ПОЛЬЗОВАТЬСЯ
----------------
1. Выберите модель в каталоге. Их 190: стол 10, кухня 36, хранение 21, декор 12, игрушки 12,
   праздник 55, канцелярия 40, сад 4.
2. Настройте параметры (размеры) — раскладка пересчитается сразу.
3. Проверьте настройки станка: «Фанера 3 мм · A4» в правом верхнем углу. Там же толщина,
   ширина реза (kerf) и зазор для шипов.
4. Скачайте «Скачать всё (ZIP)» — внутри SVG и DXF по листам + инструкция.
   Или скачайте один лист: «SVG листа» / «DXF листа».

КОНВЕРТЕР ГОТОВЫХ МОДЕЛЕЙ
-------------------------
Вкладка «Конвертер» принимает SVG и DXF от других мастеров и из интернета.
Программа находит детали и отверстия, проверяет размеры, при необходимости вписывает в A4,
добавляет компенсацию реза и раскладывает по листам. На выходе — те же SVG/DXF.

ЧТО В ФАЙЛАХ
------------
* Миллиметры, масштаб 1:1. В SVG — красный слой, в DXF — слой CUT.
* Только контуры реза: без рамок листа, подписей и лишних линий.
* Детали уже разложены на A4 с полями 5 мм и расстоянием 4 мм.
* Компенсация реза: наружные контуры расширены, отверстия сжаты на половину kerf.

ПЕРЕД РЕЗКОЙ
------------
1. Загрузите файл в LightBurn / RDWorks / LaserGRBL. Проверьте единицы — миллиметры, масштаб 100 %.
2. Сначала вырежьте один тестовый паз и проверьте посадку шипа.
   Туго — увеличьте зазор на 0,05–0,1 мм в настройках и пересоберите файл. Свободно — уменьшите.
3. Работайте с вытяжкой, не оставляйте лазер без присмотра.
4. Не используйте открытый огонь внутри деревянных изделий — только LED-свечи.

ЛИЦЕНЗИИ
--------
Программа бесплатная (MIT). Внутри используется Electron (MIT/BSD) и Clipper (Boost).
Подробности — в файле THIRD-PARTY-LICENSES.txt рядом.

© ${YEAR} ${APP_NAME}
`;
const LICENSES = `«Раскрой» — компоненты и лицензии
=====================================

Electron (включая Chromium и Node.js)
  Лицензия: MIT (Electron), BSD-3-Clause и другие открытые лицензии (Chromium, Node.js)
  Сайт: https://www.electronjs.org/

Clipper 6 (компенсация реза и логические операции с контурами)
  Автор: Angus Johnson
  Лицензия: Boost Software License 1.0
  Сайт: http://www.angusj.com/delphi/clipper.php

esbuild, @electron/asar, resedit (только для сборки, в готовую программу не входят)
  Лицензия: MIT

Шрифты: интерфейс использует системные шрифты macOS/Windows; отдельные шрифты в программу не входят.

Исходный код «Раскроя» распространяется по лицензии MIT — используйте, изучайте и меняйте свободно.
`;
const MIT = `MIT License

Copyright (c) ${YEAR} Раскрой

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

export async function release({ mac = true, win = true, quiet = false } = {}) {
  const L = layout();
  fs.mkdirSync(L.release, { recursive: true });
  const t0 = Date.now();
  const done = [];

  log.step('1/5 Интерфейс (один файл)');
  const { build } = await import('./build.mjs');
  await build({ quiet: true });

  log.step('2/5 Иконки');
  const { buildIcons } = await import('./make-icons.mjs');
  buildIcons({ quiet: true });

  if (mac) {
    log.step('3/5 Приложения macOS (Apple Silicon + Intel)');
    const { packageMac } = await import('./package-mac.mjs');
    const macs = await packageMac({ arches: ['arm64', 'x64'], quiet: true });
    for (const m of macs) {
      done.push(`Раскрой${m.arch === 'x64' ? ' (Intel)' : ''}.app`, path.basename(m.dmg));
    }
  }

  if (win) {
    log.step('4/5 Приложение Windows');
    const { packageWin } = await import('./package-win.mjs');
    const w = await packageWin({ quiet: true });
    done.push(path.basename(w.zip));
  }

  log.step('5/5 HTML для браузера и инструкции');
  const htmlSrc = L.distHtml;
  if (!fs.existsSync(htmlSrc)) throw new Error('Нет dist/index.html — сборка интерфейса не удалась');
  const browser = path.join(L.release, 'Raskroy-Browser.html');
  fs.copyFileSync(htmlSrc, browser);
  fs.writeFileSync(path.join(L.release, 'ЧИТАЙ-МЕНЯ.txt'), '\ufeff' + README_TEXT, 'utf8');
  fs.writeFileSync(path.join(L.release, 'THIRD-PARTY-LICENSES.txt'), LICENSES, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'LICENSE'), MIT, 'utf8');
  done.push('Raskroy-Browser.html', 'ЧИТАЙ-МЕНЯ.txt', 'THIRD-PARTY-LICENSES.txt');

  if (!quiet) {
    log.ok(`готово за ${((Date.now() - t0) / 1000).toFixed(0)} с`);
    for (const f of fs.readdirSync(L.release).sort()) {
      const p = path.join(L.release, f);
      const st = fs.statSync(p);
      log.info(`  ${f}${st.isDirectory() ? '/' : ` — ${fmtSize(st.size)}`}`);
    }
  }
  return done;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const argv = process.argv.slice(2);
  release({ mac: !argv.includes('--skip-mac'), win: !argv.includes('--skip-win') }).catch((e) => {
    log.err(e.stack || e.message);
    process.exit(1);
  });
}
