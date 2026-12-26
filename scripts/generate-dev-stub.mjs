import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const pkg = JSON.parse(readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const distDir = path.join(rootDir, 'dist');
mkdirSync(distDir, { recursive: true });

const builtScriptPath = path.join(distDir, 'hero-study-navigation-plus.user.js');
const normalizedPath = builtScriptPath.replace(/\\/g, '/');
const fileUrl = normalizedPath.startsWith('/') ? `file://${normalizedPath}` : `file:///${normalizedPath}`;

const devStub = `// ==UserScript==
// @name        Hero.Study навигация+ [DEV local]
// @namespace   Violentmonkey Scripts
// @match       https://admin.aogu.hero.study/*
// @run-at      document-start
// @grant       GM_addStyle
// @grant       GM_notification
// @version     ${pkg.version}
// @author      Steam-G
// @description Локальная dev-заглушка для Hero.Study навигация+ (подгружает dist/hero-study-navigation-plus.user.js)
// @require     ${fileUrl}
// ==/UserScript==
`;

const stubPath = path.join(distDir, 'hero-study-navigation-plus.dev.user.js');
writeFileSync(stubPath, devStub, 'utf8');
console.log(`Generated dev stub: ${stubPath}`);
