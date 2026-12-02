// electron-builder CLI ожидает argv без пути к скрипту (запуск из нестандартного окружения).
process.argv.splice(1, 1);
require('../node_modules/electron-builder/out/cli/cli.js');
