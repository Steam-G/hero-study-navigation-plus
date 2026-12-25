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
        'Добавляет кнопки с иконками, стилизация, всплывающие подсказки сверху, транслитерацию ФИО, быстрые и ускоренные каскадные кнопки рейтингов, быстрый переход в транскриптах, автоотслеживание статуса синхронизации ЕПВО и компактную таблицу ведомости',
    match: [
        'https://admin.aogu.hero.study/ru/learner*',
        'https://admin.aogu.hero.study/ru/diplom/*',
        'https://admin.aogu.hero.study/ru/graduate/*',
        'https://admin.aogu.hero.study/ru/sync-data/view*',
        'https://admin.aogu.hero.study/*/subject/view-content/*',
        'https://admin.aogu.hero.study/ru/transcript*',
        'https://admin.aogu.hero.study/*/gradebook/*',
    ],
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
