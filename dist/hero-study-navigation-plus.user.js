// ==UserScript==
// @name         Hero.Study навигация+
// @namespace    Violentmonkey Scripts
// @version      1.9.7
// @author       Steam-G
// @description  Добавляет кнопки с иконками, стилизация, всплывающие подсказки сверху, транслитерацию ФИО, быстрые и ускоренные каскадные кнопки рейтингов, быстрый переход в транскриптах и автоотслеживание статуса синхронизации ЕПВО
// @match        https://admin.aogu.hero.study/ru/learner*
// @match        https://admin.aogu.hero.study/ru/diplom/*
// @match        https://admin.aogu.hero.study/ru/graduate/*
// @match        https://admin.aogu.hero.study/ru/sync-data/view*
// @match        https://admin.aogu.hero.study/*/subject/view-content/*
// @match        https://admin.aogu.hero.study/ru/transcript*
// @grant        GM_addStyle
// @grant        GM_notification
// ==/UserScript==

(function() {
	"use strict";
	function addStyle(css) {
		if (typeof GM_addStyle === "function") {
			GM_addStyle(css);
			return;
		}
		const style = document.createElement("style");
		style.textContent = css;
		(document.head || document.documentElement).appendChild(style);
	}
	function notify(options) {
		if (typeof GM_notification !== "function") return;
		try {
			GM_notification(options);
		} catch (_) {}
	}
	function initDiplomPrint() {
		if (!window.location.href.includes("/ru/diplom/print")) return false;
		addStyle(".diplom-macros-free-text { white-space: normal !important; }");
		return true;
	}
	var stateGetters = new Map();
	var listenerAttached = false;
	function registerDebugState(key, getter) {
		stateGetters.set(key, getter);
	}
	function initDebugBridge(version, activeFeatures) {
		const root = document.documentElement;
		if (!root) return;
		root.dataset.heroNavVersion = version;
		root.dataset.heroNavFeatures = activeFeatures.join(",");
		if (listenerAttached) return;
		listenerAttached = true;
		document.addEventListener("hero-study:inspect", () => {
			const state = {};
			stateGetters.forEach((getter, key) => {
				try {
					state[key] = getter();
				} catch (err) {
					state[key] = { error: err instanceof Error ? err.message : String(err) };
				}
			});
			const snapshot = {
				version,
				path: window.location.pathname,
				activeFeatures,
				state,
				timestamp: new Date().toISOString()
			};
			root.dataset.heroNavDebug = JSON.stringify(snapshot);
			console.info("[Hero.Study навигация+]", snapshot);
		});
	}
	function initFastRatings(path) {
		if (!path.includes("/subject/view-content")) return false;
		const BATCH_CONCURRENCY = 4;
		const BATCH_START_DELAY = 60;
		const MAX_RETRIES = 1;
		addStyle(`
        .hero-fast-btn-group { display: inline-flex; gap: 3px; margin-left: 8px; vertical-align: middle; position: relative; z-index: 10; white-space: nowrap; }
        .hero-fast-btn { padding: 0 7px; height: 22px; line-height: 20px; border: 1px solid #ccc; border-radius: 4px; background-color: #fff; cursor: pointer; font-weight: 600; font-size: 12px; color: #333; transition: all 0.2s ease; display: inline-flex; align-items: center; justify-content: center; pointer-events: auto !important; }
        .hero-fast-btn:hover { background-color: #e9ecef; }
        .hero-fast-btn.btn-1:hover, .hero-fast-btn.btn-up:hover { border-color: #0d6efd; color: #0d6efd; }
        .hero-fast-btn.btn-2:hover, .hero-fast-btn.btn-down:hover { border-color: #198754; color: #198754; }
        .hero-fast-btn.btn-up, .hero-fast-btn.btn-down { padding: 0 5px; color: #555; background-color: #f8f9fa; }
        .hero-fast-btn.queued { opacity: 0.55; pointer-events: none !important; background: #f8f9fa; border-style: dashed; }
        .hero-fast-btn.loading { opacity: 0.85; pointer-events: none !important; background: #e7f1ff; border-color: #86b7fe; border-style: solid; }
        .hero-fast-btn.success { background-color: #d1e7dd; border-color: #198754; color: #0f5132; }
        .hero-fast-btn.error { background-color: #f8d7da; border-color: #dc3545; color: #842029; }
        .hero-fast-btn.batch-stop { background-color: #fff3cd; border-color: #dc3545; color: #dc3545; }
        .hero-fast-row-active { outline: 2px solid #0d6efd !important; outline-offset: -2px; }
    `);
		const groupMetaMap = new WeakMap();
		const batchState = {
			running: false,
			cancelled: false
		};
		registerDebugState("fastRatings", () => ({ ...batchState }));
		const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && batchState.running) batchState.cancelled = true;
		});
		async function updateRating(url, newRating, button, rowTextNode, retriesLeft = MAX_RETRIES) {
			const originalText = button.dataset.origText || button.innerText;
			clearTimeout(button._resetTimer);
			button.classList.remove("queued", "success", "error");
			button.classList.add("loading");
			button.innerText = "⏳";
			try {
				const getResp = await fetch(url, { credentials: "same-origin" });
				if (!getResp.ok) throw new Error(`GET ${getResp.status}`);
				const html = await getResp.text();
				const form = new DOMParser().parseFromString(html, "text/html").querySelector("form");
				if (!form) throw new Error("Форма не найдена");
				const formData = new FormData(form);
				formData.set("rating", newRating);
				const payload = new URLSearchParams(formData).toString();
				const postResp = await fetch(url, {
					method: "POST",
					headers: { "Content-Type": "application/x-www-form-urlencoded" },
					credentials: "same-origin",
					redirect: "manual",
					body: payload
				});
				if (postResp.ok || postResp.type === "opaqueredirect" || postResp.status === 302) {
					button.classList.remove("loading", "queued");
					button.classList.add("success");
					button.innerText = "✔";
					if (rowTextNode) rowTextNode.nodeValue = rowTextNode.nodeValue.replace(/Рейтинг\s*№\s*\d+/, `Рейтинг №${newRating}`);
					button._resetTimer = setTimeout(() => {
						button.classList.remove("success");
						button.innerText = originalText;
					}, 2e3);
					return true;
				} else throw new Error(`POST ${postResp.status}`);
			} catch (error) {
				if (retriesLeft > 0 && !batchState.cancelled) {
					await sleep(300);
					return updateRating(url, newRating, button, rowTextNode, retriesLeft - 1);
				}
				console.error("Ошибка при обновлении:", error);
				button.classList.remove("loading", "queued");
				button.classList.add("error");
				button.innerText = "✖";
				button._resetTimer = setTimeout(() => {
					button.classList.remove("error");
					button.innerText = originalText;
				}, 2e3);
				return false;
			}
		}
		function collectContiguousSiblings(startItem) {
			const isSingleLessonItem = (el) => el && el.tagName === startItem.tagName && el.querySelectorAll(".hero-fast-btn-group").length === 1;
			const prevItems = [];
			let curr = startItem.previousElementSibling;
			while (isSingleLessonItem(curr)) {
				prevItems.push(curr);
				curr = curr.previousElementSibling;
			}
			const nextItems = [];
			curr = startItem.nextElementSibling;
			while (isSingleLessonItem(curr)) {
				nextItems.push(curr);
				curr = curr.nextElementSibling;
			}
			return [
				...prevItems.reverse(),
				startItem,
				...nextItems
			].map((el) => el.querySelector(".hero-fast-btn-group")).filter(Boolean);
		}
		function getBlockBtnGroups(startBtnGroup) {
			let item = startBtnGroup;
			while (item && item.parentElement && item.parentElement !== document.body) {
				const parent = item.parentElement;
				if (item.tagName === "LI" && (parent.tagName === "OL" || parent.tagName === "UL") && item.querySelectorAll(".hero-fast-btn-group").length === 1 && item.querySelector("a[href*=\"/lesson/update/\"]")) return collectContiguousSiblings(item);
				if (item.tagName !== "LI" && parent.querySelectorAll(".hero-fast-btn-group").length > 1 && item.querySelectorAll(".hero-fast-btn-group").length === 1) return collectContiguousSiblings(item);
				item = parent;
			}
			return [startBtnGroup];
		}
		async function runBatchRating(startBtnGroup, targetRating, direction, triggerBtn) {
			if (batchState.running) {
				batchState.cancelled = true;
				return;
			}
			const blockGroups = getBlockBtnGroups(startBtnGroup);
			const startIndex = blockGroups.indexOf(startBtnGroup);
			if (startIndex === -1) return;
			const orderedGroups = direction === "down" ? blockGroups.slice(startIndex) : blockGroups.slice(0, startIndex + 1).reverse();
			const alreadySetRegex = new RegExp(`Рейтинг\\s*№\\s*${targetRating}(?!\\d)`);
			const tasks = orderedGroups.map((group) => groupMetaMap.get(group)).filter((meta) => meta && !(meta.ratingTextNode && alreadySetRegex.test(meta.ratingTextNode.nodeValue))).map((meta) => ({
				meta,
				targetBtn: targetRating === "1" ? meta.btn1 : meta.btn2,
				started: false
			}));
			if (tasks.length === 0) return;
			batchState.running = true;
			batchState.cancelled = false;
			const origArrowText = triggerBtn.dataset.origText || triggerBtn.innerText;
			const origArrowTitle = triggerBtn.title;
			triggerBtn.classList.add("batch-stop");
			triggerBtn.innerText = "⏹";
			triggerBtn.title = "Остановить каскад (или нажмите Esc)";
			tasks.forEach(({ targetBtn }) => {
				clearTimeout(targetBtn._resetTimer);
				targetBtn.classList.remove("success", "error", "loading");
				targetBtn.classList.add("queued");
				targetBtn.innerText = "⏳";
			});
			let nextIndex = 0;
			const workerCount = Math.min(BATCH_CONCURRENCY, tasks.length);
			async function worker(workerId) {
				if (workerId > 0) await sleep(workerId * BATCH_START_DELAY);
				while (!batchState.cancelled) {
					const currentIdx = nextIndex++;
					if (currentIdx >= tasks.length) break;
					const task = tasks[currentIdx];
					task.started = true;
					task.meta.row.classList.add("hero-fast-row-active");
					try {
						await updateRating(task.meta.url, targetRating, task.targetBtn, task.meta.ratingTextNode);
					} finally {
						task.meta.row.classList.remove("hero-fast-row-active");
					}
					if (!batchState.cancelled) await sleep(BATCH_START_DELAY);
				}
			}
			try {
				await Promise.all(Array.from({ length: workerCount }, (_, id) => worker(id)));
			} finally {
				tasks.forEach((task) => {
					if (!task.started) {
						task.targetBtn.classList.remove("queued", "loading");
						task.targetBtn.innerText = task.targetBtn.dataset.origText || targetRating;
					}
				});
				triggerBtn.classList.remove("batch-stop");
				triggerBtn.innerText = origArrowText;
				triggerBtn.title = origArrowTitle;
				batchState.running = false;
				batchState.cancelled = false;
			}
		}
		function injectButtons() {
			document.querySelectorAll("a[href*=\"/lesson/update/\"]").forEach((link) => {
				let row = link.parentElement;
				while (row && row !== document.body && row.offsetWidth < 300) row = row.parentElement;
				if (!row || row === document.body) return;
				if (row.querySelector(".hero-fast-btn-group")) return;
				const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, null, false);
				let ratingTextNode = null;
				let currentNode;
				while (currentNode = walker.nextNode()) if (currentNode.nodeValue.includes("Рейтинг №")) {
					ratingTextNode = currentNode;
					break;
				}
				if (ratingTextNode) {
					const btnGroup = document.createElement("span");
					btnGroup.className = "hero-fast-btn-group";
					const makeBtn = (className, text, title) => {
						const btn = document.createElement("button");
						btn.type = "button";
						btn.className = `hero-fast-btn ${className}`;
						btn.innerText = text;
						btn.dataset.origText = text;
						btn.title = title;
						return btn;
					};
					const btnUp = makeBtn("btn-up", "↑", "Рейтинг 1 для этого занятия и всех выше в блоке (Esc — стоп)");
					const btn1 = makeBtn("btn-1", "1", "Установить Рейтинг 1");
					const btn2 = makeBtn("btn-2", "2", "Установить Рейтинг 2");
					const btnDown = makeBtn("btn-down", "↓", "Рейтинг 2 для этого занятия и всех ниже в блоке (Esc — стоп)");
					btnGroup.append(btnUp, btn1, btn2, btnDown);
					ratingTextNode.parentNode.insertBefore(btnGroup, ratingTextNode.nextSibling);
					groupMetaMap.set(btnGroup, {
						url: link.href,
						btn1,
						btn2,
						btnUp,
						btnDown,
						ratingTextNode,
						row
					});
					btnUp.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						runBatchRating(btnGroup, "1", "up", btnUp);
					};
					btn1.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						updateRating(link.href, "1", btn1, ratingTextNode);
					};
					btn2.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						updateRating(link.href, "2", btn2, ratingTextNode);
					};
					btnDown.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						runBatchRating(btnGroup, "2", "down", btnDown);
					};
				}
			});
		}
		setInterval(injectButtons, 1500);
		return true;
	}
	function waitForElement(selector, callback) {
		const existing = document.querySelector(selector);
		if (existing) {
			callback(existing);
			return;
		}
		const targetNode = document.body || document.documentElement;
		const observerOptions = {
			childList: true,
			subtree: true
		};
		const observer = new MutationObserver(() => {
			const el = document.querySelector(selector);
			if (el) {
				observer.disconnect();
				callback(el);
			}
		});
		observer.observe(targetNode, observerOptions);
	}
	function findInputByLabel(root, labelText) {
		const target = labelText.trim().toLowerCase();
		const label = Array.from(root.querySelectorAll("label")).find((lbl) => {
			return lbl.textContent.replace(/\*/g, "").replace(/\s+/g, " ").trim().toLowerCase() === target;
		});
		if (!label) return null;
		if (label.htmlFor) {
			const byFor = document.getElementById(label.htmlFor);
			if (byFor) return byFor;
		}
		const container = label.closest(".form-group, [class*=\"col-\"]") || label.parentElement;
		return container ? container.querySelector("input, textarea") : null;
	}
	var BUTTON_STYLE = `
    margin-left: 10px;
    padding: 6px;
    color: black;
    background: #ffffff00;
    border-radius: 50%;
    text-decoration: none;
    font-size: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    transition: all 0.3s ease;
    position: relative;
`;
	var TOOLTIP_STYLE = `
    position: absolute;
    top: -32px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.75);
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
    z-index: 9999;
`;
	function createButtons(studentId, containerElement, buttons) {
		if (!containerElement || !containerElement.parentNode) return;
		if (containerElement.parentElement && containerElement.parentElement.classList.contains("hero-nav-header-wrap")) return;
		const wrapper = document.createElement("div");
		wrapper.className = "hero-nav-header-wrap";
		wrapper.style.display = "inline-flex";
		wrapper.style.alignItems = "center";
		wrapper.style.gap = "8px";
		containerElement.parentNode.insertBefore(wrapper, containerElement);
		wrapper.appendChild(containerElement);
		buttons.forEach(({ label, url, icon }) => {
			const button = document.createElement("a");
			button.href = url(studentId);
			button.innerText = icon;
			button.style.cssText = BUTTON_STYLE;
			const tooltip = document.createElement("span");
			tooltip.textContent = label;
			tooltip.style.cssText = TOOLTIP_STYLE;
			button.appendChild(tooltip);
			button.onmouseenter = () => {
				button.style.transform = "scale(1.15)";
				tooltip.style.opacity = "1";
			};
			button.onmouseleave = () => {
				button.style.transform = "scale(1)";
				tooltip.style.opacity = "0";
			};
			wrapper.appendChild(button);
		});
	}
	function transliterateToLatin(text) {
		const map = {
			"а": "a",
			"ә": "a",
			"б": "b",
			"в": "v",
			"г": "g",
			"ғ": "g",
			"д": "d",
			"е": "e",
			"ё": "yo",
			"ж": "zh",
			"з": "z",
			"и": "i",
			"й": "y",
			"к": "k",
			"қ": "k",
			"л": "l",
			"м": "m",
			"н": "n",
			"ң": "n",
			"о": "o",
			"ө": "o",
			"п": "p",
			"р": "r",
			"с": "s",
			"т": "t",
			"у": "u",
			"ұ": "u",
			"ү": "u",
			"ф": "f",
			"х": "kh",
			"һ": "h",
			"ц": "ts",
			"ч": "ch",
			"ш": "sh",
			"щ": "shch",
			"ъ": "",
			"ы": "y",
			"і": "i",
			"ь": "",
			"э": "e",
			"ю": "yu",
			"я": "ya"
		};
		let result = "";
		for (let i = 0; i < text.length; i++) {
			const char = text[i];
			const lower = char.toLowerCase();
			if (!(lower in map)) {
				result += char;
				continue;
			}
			const mapped = map[lower];
			if (!(char !== lower) || !mapped) result += mapped;
			else {
				const nextChar = text[i + 1] || "";
				const isNextUpper = nextChar !== nextChar.toLowerCase() && nextChar === nextChar.toUpperCase();
				result += isNextUpper ? mapped.toUpperCase() : mapped.charAt(0).toUpperCase() + mapped.slice(1);
			}
		}
		return result;
	}
	function attachTranslitButton({ btnId, targetInput, sourceInputs, emptyAlertText }) {
		if (!targetInput || document.getElementById(btnId)) return;
		const btn = document.createElement("button");
		btn.id = btnId;
		btn.textContent = "На латиницу";
		btn.type = "button";
		btn.style.cssText = `
        margin-top: 6px;
        padding: 5px 10px;
        cursor: pointer;
        background-color: #0056b3;
        color: white;
        border: none;
        border-radius: 4px;
        font-size: 12px;
        vertical-align: middle;
    `;
		targetInput.parentNode.insertBefore(btn, targetInput.nextSibling);
		btn.addEventListener("click", function(e) {
			e.preventDefault();
			let sourceValue = "";
			for (const input of sourceInputs) if (input && input.value.trim() !== "") {
				sourceValue = input.value.trim();
				break;
			}
			if (sourceValue !== "") {
				targetInput.value = transliterateToLatin(sourceValue);
				targetInput.dispatchEvent(new Event("input", { bubbles: true }));
				targetInput.dispatchEvent(new Event("change", { bubbles: true }));
			} else alert(emptyAlertText);
		});
	}
	function initGraduateUpdateForm() {
		waitForElement("#email", (emailInput) => {
			const form = emailInput.closest("form") || document;
			const lastNameEnInput = document.getElementById("sur_name_en") || findInputByLabel(form, "Фамилия En");
			const firstNameEnInput = findInputByLabel(form, "Имя En") || form.querySelector("#name_en, #first_name_en");
			const lastNameInput = findInputByLabel(form, "Фамилия") || form.querySelector("#sur_name, #surname, #last_name");
			const lastNameDocInput = findInputByLabel(form, "Фамилия (удостоверение)");
			attachTranslitButton({
				btnId: "translit-first-name-btn",
				targetInput: firstNameEnInput,
				sourceInputs: [findInputByLabel(form, "Имя") || form.querySelector("#first_name, #name"), findInputByLabel(form, "Имя (удостоверение)")],
				emptyAlertText: "Заполните поле \"Имя\" перед транслитерацией."
			});
			attachTranslitButton({
				btnId: "translit-last-name-btn",
				targetInput: lastNameEnInput,
				sourceInputs: [lastNameInput, lastNameDocInput],
				emptyAlertText: "Заполните поле \"Фамилия\" перед транслитерацией."
			});
			if (lastNameEnInput && emailInput && !document.getElementById("generate-email-btn")) {
				const btn = document.createElement("button");
				btn.id = "generate-email-btn";
				btn.textContent = "Сгенерировать Email";
				btn.type = "button";
				btn.style.cssText = "margin-left: 10px; padding: 6px 12px; cursor: pointer; background-color: #0056b3; color: white; border: none; border-radius: 4px; font-size: 12px; vertical-align: middle;";
				emailInput.parentNode.insertBefore(btn, emailInput.nextSibling);
				btn.addEventListener("click", function(e) {
					e.preventDefault();
					const lastName = lastNameEnInput.value.trim();
					if (lastName !== "") {
						emailInput.value = lastName + "@k.kz";
						emailInput.dispatchEvent(new Event("input", { bubbles: true }));
						emailInput.dispatchEvent(new Event("change", { bubbles: true }));
					} else alert("Заполните поле \"Фамилия En\" перед генерацией email.");
				});
			}
		});
	}
	function initNavigation(path) {
		if (path.includes("/ru/learner/view")) {
			waitForElement("h1", (headerElement) => {
				const studentId = new URLSearchParams(window.location.search).get("id");
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, headerElement, [{
					label: "Транскрипт",
					url: (id) => `/ru/transcript/${id}`,
					icon: "📄"
				}, {
					label: "Диплом",
					url: (id) => `/ru/diplom/view?id=${id}`,
					icon: "🎓"
				}]);
			});
			return ["navigation:learner-view"];
		}
		if (path.includes("/ru/learner/")) {
			waitForElement("h1.ellipse-text.line-2", (studentNameElement) => {
				const studentId = window.location.pathname.split("/").pop();
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, studentNameElement, [
					{
						label: "Транскрипт",
						url: (id) => `/ru/transcript/${id}`,
						icon: "📄"
					},
					{
						label: "Диплом",
						url: (id) => `/ru/diplom/view?id=${id}`,
						icon: "🎓"
					},
					{
						label: "Расписание",
						url: (id) => `/ru/schedule-learner/view/?id=${id}`,
						icon: "🗓️"
					},
					{
						label: "Успеваемость",
						url: (id) => `/ru/report/learner-report?year_id=12&semester_id=112&qualification_id=4&learner_id=${id}`,
						icon: "💼"
					}
				]);
			});
			return ["navigation:learner"];
		}
		if (path.includes("/ru/diplom/view")) {
			waitForElement("h1", (headerElement) => {
				const studentId = new URLSearchParams(window.location.search).get("id");
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, headerElement, [{
					label: "Профиль студента",
					url: (id) => `/ru/learner/${id}`,
					icon: "👤"
				}]);
			});
			return ["navigation:diplom-view"];
		}
		if (path.includes("/ru/diplom/")) {
			waitForElement("h1", (headerElement) => {
				const studentId = window.location.pathname.split("/").pop();
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, headerElement, [{
					label: "Профиль студента",
					url: (id) => `/ru/learner/${id}`,
					icon: "👤"
				}]);
			});
			return ["navigation:diplom"];
		}
		if (path.includes("/ru/graduate/")) {
			const matched = ["navigation:graduate"];
			waitForElement("h1.ellipse-text.line-2", (studentNameElement) => {
				const studentId = window.location.pathname.split("/").pop();
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, studentNameElement, [{
					label: "Транскрипт",
					url: (id) => `/ru/transcript/${id}`,
					icon: "📄"
				}, {
					label: "Диплом",
					url: (id) => `/ru/diplom/view?id=${id}`,
					icon: "🎓"
				}]);
			});
			if (path.includes("/ru/graduate/update")) {
				initGraduateUpdateForm();
				matched.push("graduate-update-form");
			}
			return matched;
		}
		if (path.includes("/ru/sync-data/view")) {
			waitForElement("h1", (headerElement) => {
				const id = new URLSearchParams(window.location.search).get("id");
				if (!id || isNaN(id)) return;
				createButtons(id, headerElement, [
					{
						label: "Синхронизировать",
						url: () => `/ru/sync-data/create${window.location.search}`,
						icon: "🔄"
					},
					{
						label: "ИУПы активные",
						url: (currentId) => `/ru/individual-education-plan/index?learner_id=${currentId}`,
						icon: "📋"
					},
					{
						label: "ИУПы архивные",
						url: (currentId) => `/ru/individual-education-plan/archive?learner_id=${currentId}`,
						icon: "🗄"
					}
				]);
			});
			return ["navigation:sync-data-view"];
		}
		return [];
	}
	function initSyncDataWatcher(path) {
		if (!path.includes("/ru/sync-data/view")) return false;
		const SYNC_CONFIG = {
			INTERVAL_MS: 4e3,
			PENDING_STATUSES: [
				"в очереди",
				"в процессе",
				"обработка",
				"в обработке",
				"ожидание"
			],
			AUTO_RELOAD_ON_CHANGE: true,
			NOTIFY_ON_CHANGE: true
		};
		const watcherState = {
			active: false,
			initialStatus: null,
			lastStatus: null,
			attempts: 0
		};
		registerDebugState("syncWatcher", () => ({ ...watcherState }));
		addStyle(`
        .hero-sync-wrap {
            margin-left: 10px;
            font-size: 12px;
            color: #555;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            vertical-align: middle;
        }
        .hero-sync-badge {
            padding: 2px 8px;
            border-radius: 10px;
            background: #e8f0fe;
            color: #1967d2;
            font-weight: 500;
        }
        .hero-sync-badge.done {
            background: #e6f4ea;
            color: #137333;
        }
        .hero-sync-badge.warn {
            background: #fff3cd;
            color: #856404;
        }
        .hero-sync-btn {
            padding: 1px 8px;
            font-size: 11px;
            cursor: pointer;
            border: 1px solid #ccc;
            border-radius: 4px;
            background: #fff;
            color: #333;
            transition: background-color 0.2s ease;
        }
        .hero-sync-btn:hover {
            background: #e9ecef;
        }
    `);
		function getSyncValueCell(doc, labelRegex) {
			const rows = doc.querySelectorAll("table tr");
			for (const row of rows) {
				const cells = row.querySelectorAll("th, td");
				if (cells.length >= 2 && labelRegex.test(cells[0].textContent.replace(/\s+/g, " ").trim())) return cells[1];
			}
			return null;
		}
		function initSyncWatcher(statusCell) {
			if (!statusCell || statusCell.querySelector(".hero-sync-wrap")) return;
			const normalize = (str) => str.replace(/\s+/g, " ").trim();
			const isPending = (text) => SYNC_CONFIG.PENDING_STATUSES.includes(text.toLowerCase());
			const initialStatus = normalize(statusCell.textContent);
			watcherState.initialStatus = initialStatus;
			watcherState.lastStatus = initialStatus;
			if (!isPending(initialStatus)) return;
			const originalTitle = document.title;
			let isPolling = false;
			let timerId = null;
			let attempts = 0;
			const uiWrap = document.createElement("span");
			uiWrap.className = "hero-sync-wrap";
			const badge = document.createElement("span");
			badge.className = "hero-sync-badge";
			badge.textContent = "⏳ отслеживание...";
			const toggleBtn = document.createElement("button");
			toggleBtn.type = "button";
			toggleBtn.className = "hero-sync-btn";
			toggleBtn.textContent = "Пауза";
			uiWrap.append(badge, toggleBtn);
			statusCell.appendChild(uiWrap);
			function stopPolling(reasonText, isWarn = false) {
				isPolling = false;
				watcherState.active = false;
				clearTimeout(timerId);
				toggleBtn.textContent = "Возобновить";
				badge.classList.toggle("warn", isWarn);
				if (reasonText) badge.textContent = reasonText;
				document.title = originalTitle;
			}
			function startPolling() {
				if (isPolling) return;
				isPolling = true;
				watcherState.active = true;
				badge.classList.remove("warn", "done");
				toggleBtn.textContent = "Пауза";
				document.title = `⏳ ${originalTitle}`;
				checkStatus();
			}
			toggleBtn.addEventListener("click", () => {
				if (isPolling) stopPolling("⏸ на паузе");
				else startPolling();
			});
			async function checkStatus() {
				if (!isPolling) return;
				attempts++;
				watcherState.attempts = attempts;
				badge.textContent = `⏳ проверка #${attempts}...`;
				try {
					const response = await fetch(window.location.href, {
						credentials: "same-origin",
						cache: "no-store"
					});
					if (response.redirected && !response.url.includes("sync-data/view")) {
						stopPolling("⚠️ сессия истекла", true);
						return;
					}
					if (!response.ok) throw new Error(`HTTP ${response.status}`);
					const html = await response.text();
					const doc = new DOMParser().parseFromString(html, "text/html");
					const newStatusCell = getSyncValueCell(doc, /статус синхронизации/i);
					if (!newStatusCell) throw new Error("Ячейка статуса не найдена");
					const newStatus = normalize(newStatusCell.textContent);
					watcherState.lastStatus = newStatus;
					if (newStatus.toLowerCase() !== initialStatus.toLowerCase() && !isPending(newStatus)) {
						isPolling = false;
						watcherState.active = false;
						clearTimeout(timerId);
						document.title = `✅ [${newStatus}] ${originalTitle}`;
						if (SYNC_CONFIG.NOTIFY_ON_CHANGE) notify({
							title: "Синхронизация ЕПВО завершена",
							text: `Запись ${originalTitle.split("|")[0].trim()}: ${newStatus}`,
							timeout: 6e3,
							onclick: () => window.focus()
						});
						if (SYNC_CONFIG.AUTO_RELOAD_ON_CHANGE) {
							badge.classList.remove("warn");
							badge.classList.add("done");
							badge.textContent = `✅ ${newStatus} — обновляю...`;
							window.location.reload();
						} else {
							statusCell.textContent = newStatus;
							const liveDateCell = getSyncValueCell(document, /дата и время синхронизации/i);
							const newDateCell = getSyncValueCell(doc, /дата и время синхронизации/i);
							if (liveDateCell && newDateCell) liveDateCell.textContent = normalize(newDateCell.textContent);
						}
						return;
					}
					badge.classList.remove("warn");
					badge.textContent = `⏳ ${newStatus.toLowerCase()} (проверок: ${attempts})`;
				} catch (err) {
					console.warn("[Hero.Study Sync Watcher]", err);
					badge.classList.add("warn");
					badge.textContent = "⚠️ ошибка сети, повтор...";
				}
				if (isPolling) timerId = setTimeout(checkStatus, SYNC_CONFIG.INTERVAL_MS);
			}
			startPolling();
		}
		waitForElement("table", () => {
			const statusCell = getSyncValueCell(document, /статус синхронизации/i);
			if (statusCell) initSyncWatcher(statusCell);
		});
		return true;
	}
	function initTranscriptButtons(path) {
		if (!path.includes("/ru/transcript/")) return false;
		const semesterMap = {
			"Весенний 2021": 98,
			"Осенний 2021": 99,
			"Осенний 2022": 101,
			"Весенний 2023": 102,
			"Осенний 2023": 103,
			"Осенний 2024": 105,
			"Весенний 2025": 106,
			"Осенний 2025": 107,
			"Летний 2022": 109,
			"Весенний 2026": 112,
			"Осенний 2026": 113,
			"Весенний 2027": 114,
			"Летний 2023": 115,
			"Осенний 2027": 116,
			"Весенний 2028": 117,
			"Летний 2024": 118,
			"Осенний 2028": 119,
			"Весенний 2029": 120,
			"Летний 2025": 123,
			"Осенний 2029": 125
		};
		function injectTranscriptButtons() {
			document.querySelectorAll("table").forEach((table) => {
				const headers = Array.from(table.querySelectorAll("thead th, thead td"));
				const idIndex = headers.findIndex((h) => h.textContent.toUpperCase().includes("ID ДИСЦИПЛИНЫ"));
				const semIndex = headers.findIndex((h) => h.textContent.toUpperCase().includes("СЕМЕСТР"));
				if (idIndex === -1 || semIndex === -1) return;
				table.querySelectorAll("tbody tr").forEach((row) => {
					const cells = row.querySelectorAll("td");
					if (cells.length > Math.max(idIndex, semIndex)) {
						const idCell = cells[idIndex];
						const semCell = cells[semIndex];
						if (idCell && semCell && !idCell.querySelector(".hero-transcript-fast-btn")) {
							const subjectId = idCell.textContent.replace(/\D/g, "");
							const semesterName = semCell.textContent.replace(/\s+/g, " ").trim();
							if (subjectId && semesterMap[semesterName]) {
								const link = `/ru/load/draw-learner-all?semester_id=${semesterMap[semesterName]}&subject_id=${subjectId}&page=1&per-page=10`;
								const btn = document.createElement("a");
								btn.href = link;
								btn.target = "_blank";
								btn.innerHTML = "📝";
								btn.className = "hero-transcript-fast-btn";
								btn.title = "Перейти к массовой регистрации";
								btn.style.cssText = `
                                margin-left: 8px;
                                text-decoration: none;
                                font-size: 16px;
                                cursor: pointer;
                                transition: transform 0.2s ease;
                                display: inline-block;
                                vertical-align: middle;
                            `;
								btn.onmouseenter = () => btn.style.transform = "scale(1.2)";
								btn.onmouseleave = () => btn.style.transform = "scale(1)";
								idCell.style.whiteSpace = "nowrap";
								idCell.appendChild(btn);
							}
						}
					}
				});
			});
		}
		setInterval(injectTranscriptButtons, 1500);
		return true;
	}
	var activeFeatures = [];
	if (initDiplomPrint()) activeFeatures.push("diplom-print");
	var path = window.location.pathname;
	activeFeatures.push(...initNavigation(path));
	if (initFastRatings(path)) activeFeatures.push("fast-ratings");
	if (initTranscriptButtons(path)) activeFeatures.push("transcript");
	if (initSyncDataWatcher(path)) activeFeatures.push("sync-watcher");
	initDebugBridge("1.9.7", activeFeatures);
})();
