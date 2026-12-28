import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export const USERSCRIPT_META = {
    name: 'Hero.Study навигация+',
    namespace: 'Violentmonkey Scripts',
    version: pkg.version,
    author: 'Steam-G',
    description:
        'Добавляет кнопки с иконками, стилизация, всплывающие подсказки сверху, транслитерацию ФИО, быстрые и ускоренные каскадные кнопки рейтингов, быстрый переход в транскриптах, компактную таблицу ведомости, компактный вид ИУП, компактный вид транскрипта, создание справок и ночной режим',
    match: ['https://admin.aogu.hero.study/*'],
    'run-at': 'document-start',
    grant: ['GM_addStyle', 'GM_notification'],
};

export default defineConfig({
    define: {
        __SCRIPT_VERSION__: JSON.stringify(pkg.version),
    },
    build: {
        minify: false,
        emptyOutDir: false,
    },
    plugins: [
        monkey({
            entry: 'src/main.js',
            userscript: USERSCRIPT_META,
            build: {
                fileName: 'hero-study-navigation-plus.user.js',
                autoGrant: false,
            },
        }),
    ],
});
