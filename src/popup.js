import { rootHandle, customHandles, newEntryId, ensurePermission, describePickerError, writeMarkdown } from "./lib/fs.js";
import { cleanFilename, pathSegments } from "./lib/path.js";
import { sanitizeMarkdown } from "./lib/sanitize.js";
import { getSettings, parseTags } from "./lib/settings.js";
import { buildVars, renderTemplate } from "./lib/template.js";

const $ = (id) => document.getElementById(id);
const fields = {
	title: $("title"),
	author: $("author"),
	published: $("published"),
	description: $("description"),
	tags: $("tags"),
	preview: $("preview"),
	location: $("saveLocation"),
	chooseLocation: $("chooseLocation"),
	target: $("targetPath"),
	status: $("status"),
	save: $("save"),
	download: $("download"),
};

let settings = null;
let markdown = "";
let baseMeta = { url: "", host: "", site: "" };
let pathTemplates = [];
let savedRoot = null;
let customDirs = [];
let activeTarget = "content:0";
let ready = false;
let saving = false;
let picking = false;

const PICK_VALUE = "__pick__";
const DOWNLOADS_VALUE = "__downloads__";

// chrome.downloads 的 conflictAction 映射
const DOWNLOAD_CONFLICT = { rename: "uniquify", overwrite: "overwrite", skip: "prompt" };

function setStatus(text, kind = "") {
	fields.status.textContent = text;
	fields.status.className = `status ${kind}`.trim();
}

function sleep(ms) {
	return new Promise((r) => setTimeout(r, ms));
}

function currentMeta() {
	return {
		...baseMeta,
		title: fields.title.value.trim(),
		author: fields.author.value.trim(),
		published: fields.published.value.trim(),
		description: fields.description.value.trim(),
	};
}

function buildOutput() {
	const tags = parseTags(fields.tags.value);
	const body = settings.sanitize ? sanitizeMarkdown(markdown) : markdown;
	const vars = buildVars({ meta: currentMeta(), markdown: body, tags });
	return {
		vars,
		content: renderTemplate(settings.template, vars),
	};
}

function findCustom(id) {
	return customDirs.find((entry) => entry.id === id) ?? null;
}

function activeEntry() {
	const value = fields.location.value;
	if (!value.startsWith("custom:")) return null;
	return findCustom(value.slice("custom:".length));
}

function getSaveTarget(vars) {
	const filename = cleanFilename(renderTemplate(settings.filenameTemplate, vars));
	const entry = activeEntry();
	if (entry) return { kind: "custom", handle: entry.handle, segments: [], filename };
	const value = fields.location.value;
	if (value === DOWNLOADS_VALUE) return { kind: "downloads", filename };
	if (value === PICK_VALUE) throw new Error("请先选择保存目录");

	const index = Number(value.slice("content:".length));
	if (!Number.isInteger(index) || index < 0 || index >= pathTemplates.length) {
		throw new Error("请选择保存位置");
	}
	return {
		kind: "content",
		handle: savedRoot,
		segments: pathSegments(renderTemplate(pathTemplates[index], vars)),
		filename,
	};
}

function renderPreview() {
	const { vars, content } = buildOutput();
	fields.preview.value = content;
	try {
		const target = getSaveTarget(vars);
		if (target.kind === "custom") {
			fields.target.textContent = `所选目录：${target.handle.name}/${target.filename}`;
		} else if (target.kind === "downloads") {
			fields.target.textContent = `系统下载目录：${target.filename}`;
		} else {
			fields.target.textContent = `content/${[...target.segments, target.filename].join("/")}`;
		}
		fields.target.classList.remove("error");
	} catch (err) {
		fields.target.textContent = err.message;
		fields.target.classList.add("error");
	}
}

function syncControls() {
	const busy = saving || picking;
	fields.save.disabled = !ready || busy;
	fields.download.disabled = !ready || saving;
	fields.location.disabled = !ready || busy;
	fields.chooseLocation.disabled = !ready || busy;
}

function renderLocationOptions() {
	fields.location.textContent = "";
	for (const [index, path] of pathTemplates.entries()) {
		const option = document.createElement("option");
		option.value = `content:${index}`;
		const label = path || "content 根目录";
		option.textContent = index === 0 ? `默认：${label}` : label;
		fields.location.append(option);
	}
	const downloads = document.createElement("option");
	downloads.value = DOWNLOADS_VALUE;
	downloads.textContent = "系统：下载目录";
	fields.location.append(downloads);
	for (const entry of customDirs) {
		const option = document.createElement("option");
		option.value = `custom:${entry.id}`;
		option.textContent = `自定义：${entry.handle.name}`;
		fields.location.append(option);
	}
	const pick = document.createElement("option");
	pick.value = PICK_VALUE;
	pick.textContent = customDirs.length ? "＋ 选择新目录…" : "选择目录…";
	fields.location.append(pick);
}

function selectTarget(value) {
	const option = [...fields.location.options].find((item) => item.value === value);
	if (!option) return false;
	option.selected = true;
	return true;
}

function syncLocationUI() {
	const entry = activeEntry();
	fields.chooseLocation.hidden = !entry;
	fields.chooseLocation.textContent = "更换目录…";
	if (entry) fields.save.textContent = `保存到 ${entry.handle.name}`;
	else if (fields.location.value === DOWNLOADS_VALUE) fields.save.textContent = "保存到下载目录";
	else fields.save.textContent = "保存到 content";
}

function rememberDirectory(handle, replaceId) {
	if (replaceId) {
		const existing = findCustom(replaceId);
		if (existing) {
			existing.handle = handle;
			customDirs = customDirs.filter((entry) => entry === existing || entry.handle.name !== handle.name);
			return existing;
		}
	}
	const duplicated = customDirs.find((entry) => entry.handle.name === handle.name);
	if (duplicated) {
		duplicated.handle = handle;
		return duplicated;
	}
	const entry = { id: newEntryId(), handle };
	customDirs.push(entry);
	return entry;
}

async function chooseDirectory({ replaceId = null } = {}) {
	if (picking) return null;
	if (!window.showDirectoryPicker) {
		setStatus("当前浏览器不支持目录选择，请用 Chrome / Edge 桌面版", "error");
		return null;
	}
	picking = true;
	syncControls();
	setStatus("正在选择保存目录…");
	try {
		const handle = await window.showDirectoryPicker({
			id: "xeu-clipper-custom",
			mode: "readwrite",
			startIn: savedRoot ?? "documents",
		});
		const entry = rememberDirectory(handle, replaceId);
		await customHandles.save(customDirs);
		return entry;
	} catch (err) {
		if (err?.name === "AbortError") {
			setStatus("已取消，保存位置未改变");
		} else {
			setStatus(`选择目录失败：${describePickerError(err)}`, "error");
		}
		return null;
	} finally {
		picking = false;
		syncControls();
	}
}

async function pickAndSelect({ replaceId = null } = {}) {
	const entry = await chooseDirectory({ replaceId });
	renderLocationOptions();
	if (!entry) {
		selectTarget(activeTarget);
		syncLocationUI();
		renderPreview();
		return;
	}
	activeTarget = `custom:${entry.id}`;
	selectTarget(activeTarget);
	syncLocationUI();
	renderPreview();
	setStatus(`已选择保存目录：${entry.handle.name}`, "ok");
}

function setupLocations() {
	pathTemplates = [...new Set([settings.pathTemplate, ...settings.pathPresets])];
	renderLocationOptions();
	selectTarget(activeTarget);
	syncLocationUI();

	fields.chooseLocation.addEventListener("click", async () => {
		const entry = activeEntry();
		await pickAndSelect({ replaceId: entry?.id ?? null });
	});

	fields.location.addEventListener("change", async () => {
		const value = fields.location.value;
		if (value === PICK_VALUE) {
			selectTarget(activeTarget);
			await pickAndSelect();
			return;
		}
		activeTarget = value;
		syncLocationUI();
		renderPreview();
	});
}

async function saveToDownloads(filename, content, conflict) {
	const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
	const timer = setTimeout(() => URL.revokeObjectURL(url), 60_000);
	timer?.unref?.();
	const id = await chrome.downloads.download({
		url,
		filename,
		conflictAction: DOWNLOAD_CONFLICT[conflict] ?? "uniquify",
		saveAs: false,
	});
	let savedName = filename;
	try {
		const [item] = await chrome.downloads.search({ id });
		const name = item?.filename?.split(/[\\/]/).pop();
		if (name) savedName = name;
	} catch {
		// 查询不到最终文件名时退回请求的文件名
	}
	return { id, filename: savedName };
}

async function extractArticle() {
	const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
	if (!tab?.id) throw new Error("找不到当前标签页");
	if (/^(chrome|edge|about|devtools|chrome-extension):/i.test(tab.url ?? "")) {
		throw new Error("浏览器内部页面无法剪藏，请在普通网页上使用");
	}

	await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });

	let res;
	for (let attempt = 0; attempt < 3; attempt++) {
		try {
			res = await chrome.tabs.sendMessage(tab.id, {
				type: "XEU_CLIP_EXTRACT",
				mode: settings.mode,
			});
			break;
		} catch (err) {
			if (attempt === 2) throw err;
			await sleep(120);
		}
	}
	if (!res) throw new Error("页面没有响应");
	if (res.error) throw new Error(res.error);
	return res;
}

async function init() {
	settings = await getSettings();
	[savedRoot, customDirs] = await Promise.all([rootHandle.get(), customHandles.list()]);
	fields.tags.value = settings.defaultTags;
	setupLocations();

	for (const el of [fields.title, fields.author, fields.published, fields.description, fields.tags]) {
		el.addEventListener("input", renderPreview);
	}

	$("openOptions").addEventListener("click", () => chrome.runtime.openOptionsPage());

	fields.save.addEventListener("click", async () => {
		saving = true;
		syncControls();
		try {
			const { vars, content } = buildOutput();
			const target = getSaveTarget(vars);
			if (target.kind === "downloads") {
				setStatus("正在保存…");
				const res = await saveToDownloads(target.filename, content, settings.conflict);
				setStatus(`✓ 已保存到下载目录：${res.filename}`, "ok");
				return;
			}
			const { kind, handle, segments, filename } = target;
			if (!handle) {
				setStatus(kind === "custom"
					? "自定义目录已失效，请重新选择"
					: "还没有选择 content 目录，点右上角「设置」选择一次", "error");
				return;
			}
			const granted = await ensurePermission(handle, true);
			if (!granted) {
				setStatus(kind === "custom"
					? "自定义目录没有写入权限，点「更换目录…」重新选择"
					: "目录没有写入权限，请重新授权", "error");
				return;
			}
			setStatus("正在保存…");
			const res = await writeMarkdown({
				root: handle,
				segments,
				filename,
				content,
				conflict: settings.conflict,
			});
			setStatus(`✓ 已保存：${kind === "custom" ? `${handle.name}/` : ""}${res.path}`, "ok");
		} catch (err) {
			setStatus(`保存失败：${err.message}`, "error");
		} finally {
			saving = false;
			syncControls();
		}
	});

	fields.download.addEventListener("click", async () => {
		try {
			const { vars, content } = buildOutput();
			const filename = cleanFilename(renderTemplate(settings.filenameTemplate, vars));
			const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
			await chrome.downloads.download({ url, filename, saveAs: true });
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
			setStatus(`已下载 ${filename}`, "ok");
		} catch (err) {
			setStatus(`下载失败：${err.message}`, "error");
		}
	});

	try {
		const article = await extractArticle();
		baseMeta = { url: article.url, host: article.host, site: article.site };
		markdown = article.markdown;
		fields.title.value = article.title;
		fields.author.value = article.author;
		fields.published.value = article.published;
		fields.description.value = article.description;
		renderPreview();
		ready = true;
		syncControls();
		setStatus(`已提取 ${article.length} 字符${article.author ? ` · ${article.author}` : ""}`, "ok");
	} catch (err) {
		setStatus(`提取失败：${err.message}`, "error");
	}
}

init();
