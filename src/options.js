import { rootHandle, customHandles, newEntryId, ensurePermission, describePickerError } from "./lib/fs.js";
import { getSettings, saveSettings } from "./lib/settings.js";
import { DEFAULT_TEMPLATE } from "./lib/template.js";

const $ = (id) => document.getElementById(id);
const fields = {
	pathTemplate: $("pathTemplate"),
	pathPresets: $("pathPresets"),
	filenameTemplate: $("filenameTemplate"),
	conflict: $("conflict"),
	mode: $("mode"),
	defaultTags: $("defaultTags"),
	sanitize: $("sanitize"),
	template: $("template"),
	dirStatus: $("dirStatus"),
	customDirList: $("customDirList"),
	customDirStatus: $("customDirStatus"),
	saveStatus: $("saveStatus"),
};

function setDirStatus(text, kind = "") {
	fields.dirStatus.textContent = text;
	fields.dirStatus.className = `status ${kind}`.trim();
}

function setSaveStatus(text, kind = "") {
	fields.saveStatus.textContent = text;
	fields.saveStatus.className = `status ${kind}`.trim();
}

function setCustomDirStatus(text, kind = "") {
	fields.customDirStatus.textContent = text;
	fields.customDirStatus.className = `status ${kind}`.trim();
}

async function showCustomDirs() {
	const entries = await customHandles.list();
	fields.customDirList.textContent = "";
	for (const entry of entries) {
		const item = document.createElement("li");
		const name = document.createElement("span");
		name.className = "dir-name";
		name.textContent = entry.handle.name;
		const remove = document.createElement("button");
		remove.type = "button";
		remove.textContent = "移除";
		remove.addEventListener("click", async () => {
			const rest = (await customHandles.list()).filter((item) => item.id !== entry.id);
			await customHandles.save(rest);
			await showCustomDirs();
		});
		item.append(name, remove);
		fields.customDirList.append(item);
	}
	setCustomDirStatus(
		entries.length ? `已记住 ${entries.length} 个目录，剪藏时可切换` : "还没有添加其他目录",
	);
}

async function showHandle() {
	const handle = await rootHandle.get();
	if (!handle) {
		setDirStatus("未选择目录。点上面的按钮选择 content/");
		return;
	}
	const granted = await ensurePermission(handle, false);
	setDirStatus(
		`当前目录：${handle.name}${granted ? "" : "（需要重新授权，保存时会提示）"}`,
		granted ? "ok" : "",
	);
}

async function init() {
	const settings = await getSettings();
	fields.pathTemplate.value = settings.pathTemplate;
	fields.pathPresets.value = settings.pathPresets.join("\n");
	fields.filenameTemplate.value = settings.filenameTemplate;
	fields.conflict.value = settings.conflict;
	fields.mode.value = settings.mode;
	fields.defaultTags.value = settings.defaultTags;
	fields.sanitize.checked = settings.sanitize;
	fields.template.value = settings.template;
	await showHandle();
	await showCustomDirs();

	$("addCustomDir").addEventListener("click", async () => {
		try {
			if (!window.showDirectoryPicker) {
				throw new Error("当前浏览器不支持 File System Access，请用 Chrome / Edge");
			}
			const handle = await window.showDirectoryPicker({
				id: "xeu-clipper-custom",
				mode: "readwrite",
				startIn: (await rootHandle.get()) ?? "documents",
			});
			const granted = await ensurePermission(handle, true);
			const entries = await customHandles.list();
			const existing = entries.find((entry) => entry.handle.name === handle.name);
			if (existing) existing.handle = handle;
			else entries.push({ id: newEntryId(), handle });
			await customHandles.save(entries);
			await showCustomDirs();
			setCustomDirStatus(
				`已添加：${handle.name}${granted ? "" : "（未授权写入，剪藏时会再次询问）"}`,
				granted ? "ok" : "error",
			);
		} catch (err) {
			if (err?.name === "AbortError") return;
			setCustomDirStatus(`添加失败：${describePickerError(err)}`, "error");
		}
	});

	$("clearCustomDirs").addEventListener("click", async () => {
		await customHandles.clear();
		await showCustomDirs();
	});

	$("pickDir").addEventListener("click", async () => {
		try {
			if (!window.showDirectoryPicker) {
				throw new Error("当前浏览器不支持 File System Access，请用 Chrome / Edge");
			}
			const handle = await window.showDirectoryPicker({
				id: "xeu-content-root",
				mode: "readwrite",
				startIn: "documents",
			});
			await rootHandle.save(handle);
			const granted = await ensurePermission(handle, true);
			setDirStatus(`已选择：${handle.name}${granted ? "" : "（未授权写入）"}`, granted ? "ok" : "error");
		} catch (err) {
			if (err?.name === "AbortError") return;
			setDirStatus(`选择失败：${describePickerError(err)}`, "error");
		}
	});

	$("clearDir").addEventListener("click", async () => {
		await rootHandle.clear();
		setDirStatus("已清除目录，保存前需要重新选择");
	});

	$("resetTemplate").addEventListener("click", () => {
		fields.template.value = DEFAULT_TEMPLATE;
	});

	$("save").addEventListener("click", async () => {
		await saveSettings({
			pathTemplate: fields.pathTemplate.value.trim(),
			pathPresets: [...new Set(fields.pathPresets.value.split("\n").map((path) => path.trim()).filter(Boolean))],
			filenameTemplate: fields.filenameTemplate.value.trim(),
			conflict: fields.conflict.value,
			mode: fields.mode.value,
			defaultTags: fields.defaultTags.value.trim(),
			sanitize: fields.sanitize.checked,
			template: fields.template.value,
		});
		setSaveStatus("设置已保存", "ok");
		setTimeout(() => setSaveStatus(""), 2000);
	});
}

init();
