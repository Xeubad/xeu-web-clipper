import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { parseHTML } from "linkedom";
import { customHandles, rootHandle } from "../src/lib/fs.js";

const popupHtml = await readFile(new URL("../src/popup.html", import.meta.url), "utf8");

test("剪藏弹窗可在保存位置列表切换，自定义目录弹出选择器并记住多个", async () => {
	const { window, document } = parseHTML(popupHtml);
	const field = (id) => document.getElementById(id);
	const location = field("saveLocation");
	const written = [];
	const pickerCalls = [];
	const pickerQueue = [];
	const downloadCalls = [];
	let storedCustoms = [];
	const savedCounts = [];

	function directory(name, parent = [], rootLabel = name) {
		return {
			name,
			queryPermission: async () => "granted",
			getDirectoryHandle: async (child) => directory(child, [...parent, child], rootLabel),
			getFileHandle: async (file, { create }) => {
				if (!create) throw new DOMException("", "NotFoundError");
				return {
					createWritable: async () => ({
						write: async () => written.push([rootLabel, ...parent, file].filter(Boolean).join("/")),
						close: async () => {},
					}),
				};
			},
		};
	}

	const contentRoot = directory("content", [], "");
	const projectDir = directory("项目");
	const archiveDir = directory("归档");

	window.showDirectoryPicker = async (options) => {
		pickerCalls.push(options);
		const next = pickerQueue.shift();
		if (next instanceof Error) throw next;
		if (!next) throw new Error("测试未准备目录选择结果");
		return next;
	};
	globalThis.document = document;
	globalThis.window = window;
	globalThis.chrome = {
		storage: { local: {
			get: async () => ({ pathPresets: ["原始资料/收件箱", "剪藏/{{host}}"] }),
			set: async () => assert.fail("切换位置不应保存设置"),
		} },
		tabs: {
			query: async () => [{ id: 1, url: "https://example.com/article" }],
			sendMessage: async () => ({ title: "测试", author: "", published: "", description: "",
				url: "https://example.com/article", host: "example.com", site: "Example",
				markdown: "文章正文", length: 4 }),
		},
		scripting: { executeScript: async () => {} },
		downloads: {
			download: async (options) => {
				downloadCalls.push(options);
				return 42;
			},
			search: async ({ id }) => [{ id, filename: "/Users/test/Downloads/测试.md" }],
		},
	};
	rootHandle.get = async () => contentRoot;
	customHandles.list = async () => storedCustoms.map((entry) => ({ ...entry }));
	customHandles.save = async (entries) => {
		storedCustoms = entries.map((entry) => ({ ...entry }));
		savedCounts.push(entries.length);
	};

	const optionTexts = () => Array.from(location.options, (option) => option.textContent);
	const customOption = (name) => optionTexts().indexOf(`自定义：${name}`);

	function choose(index) {
		location.options[index].selected = true;
		location.dispatchEvent(new window.Event("change"));
	}

	function chooseText(text) {
		choose(optionTexts().indexOf(text));
	}

	async function flush() {
		for (let i = 0; i < 3; i++) await new Promise(setImmediate);
	}

	async function save() {
		field("save").click();
		await flush();
	}

	await import("../src/popup.js");
	await flush();
	assert.deepEqual(optionTexts(), ["默认：原始资料/收件箱", "剪藏/{{host}}", "系统：下载目录", "选择目录…"]);
	assert.equal(field("targetPath").textContent, "content/原始资料/收件箱/测试.md");
	assert.equal(field("chooseLocation").hidden, true);
	assert.equal(field("save").textContent, "保存到 content");
	assert.equal(field("save").disabled, false);
	await save();

	chooseText("系统：下载目录");
	await flush();
	assert.equal(field("targetPath").textContent, "系统下载目录：测试.md");
	assert.equal(field("chooseLocation").hidden, true);
	assert.equal(field("save").textContent, "保存到下载目录");
	await save();
	assert.equal(downloadCalls.length, 1);
	assert.equal(downloadCalls[0].filename, "测试.md");
	assert.equal(downloadCalls[0].saveAs, false);
	assert.equal(downloadCalls[0].conflictAction, "uniquify");
	assert.match(downloadCalls[0].url, /^blob:/);
	assert.match(field("status").textContent, /已保存到下载目录：测试\.md/);

	choose(1);
	assert.equal(field("targetPath").textContent, "content/剪藏/example.com/测试.md");
	await save();

	pickerQueue.push(new DOMException("用户取消", "AbortError"));
	choose(optionTexts().length - 1);
	await flush();
	assert.equal(pickerCalls.length, 1);
	assert.deepEqual(pickerCalls[0], {
		id: "xeu-clipper-custom",
		mode: "readwrite",
		startIn: contentRoot,
	});
	assert.equal(location.value, "content:1");
	assert.equal(field("targetPath").textContent, "content/剪藏/example.com/测试.md");
	assert.match(field("status").textContent, /已取消，保存位置未改变/);
	assert.equal(storedCustoms.length, 0);

	pickerQueue.push(new DOMException("系统路径", "SecurityError"));
	chooseText("选择目录…");
	await flush();
	assert.equal(pickerCalls.length, 2);
	assert.match(field("status").textContent, /系统：下载目录/);
	assert.equal(location.value, "content:1");
	assert.equal(storedCustoms.length, 0);

	pickerQueue.push(projectDir);
	chooseText("选择目录…");
	await flush();
	assert.equal(pickerCalls.length, 3);
	assert.deepEqual(optionTexts(), [
		"默认：原始资料/收件箱",
		"剪藏/{{host}}",
		"系统：下载目录",
		"自定义：项目",
		"＋ 选择新目录…",
	]);
	assert.equal(savedCounts.length, 1);
	assert.equal(storedCustoms.length, 1);
	assert.equal(storedCustoms[0].handle, projectDir);
	assert.ok(location.value.startsWith("custom:"));
	assert.equal(field("chooseLocation").hidden, false);
	assert.equal(field("chooseLocation").textContent, "更换目录…");
	assert.equal(field("save").textContent, "保存到 项目");
	assert.equal(field("targetPath").textContent, "所选目录：项目/测试.md");
	assert.match(field("status").textContent, /已选择保存目录：项目/);
	await save();

	choose(0);
	assert.equal(field("chooseLocation").hidden, true);
	assert.equal(field("save").textContent, "保存到 content");
	assert.equal(field("targetPath").textContent, "content/原始资料/收件箱/测试.md");
	choose(customOption("项目"));
	await flush();
	assert.equal(pickerCalls.length, 3);
	assert.equal(field("targetPath").textContent, "所选目录：项目/测试.md");

	pickerQueue.push(archiveDir);
	field("chooseLocation").click();
	await flush();
	assert.equal(pickerCalls.length, 4);
	assert.equal(storedCustoms.length, 1);
	assert.deepEqual(optionTexts(), [
		"默认：原始资料/收件箱",
		"剪藏/{{host}}",
		"系统：下载目录",
		"自定义：归档",
		"＋ 选择新目录…",
	]);
	assert.equal(field("save").textContent, "保存到 归档");
	assert.equal(field("targetPath").textContent, "所选目录：归档/测试.md");
	await save();

	pickerQueue.push(projectDir);
	chooseText("＋ 选择新目录…");
	await flush();
	assert.equal(pickerCalls.length, 5);
	assert.deepEqual(optionTexts(), [
		"默认：原始资料/收件箱",
		"剪藏/{{host}}",
		"系统：下载目录",
		"自定义：归档",
		"自定义：项目",
		"＋ 选择新目录…",
	]);
	assert.equal(storedCustoms.length, 2);
	assert.equal(field("targetPath").textContent, "所选目录：项目/测试.md");
	choose(customOption("归档"));
	await flush();
	assert.equal(pickerCalls.length, 5);
	assert.equal(field("targetPath").textContent, "所选目录：归档/测试.md");
	await save();

	assert.deepEqual(written, [
		"原始资料/收件箱/测试.md",
		"剪藏/example.com/测试.md",
		"项目/测试.md",
		"归档/测试.md",
		"归档/测试.md",
	]);
});
