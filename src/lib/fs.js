/**
 * File System Access：目录句柄持久化 + 写入 Markdown
 */

const DB_NAME = "xeu-clipper";
const STORE = "handles";
function openDb() {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, 1);
		req.onupgradeneeded = () => {
			if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

async function putHandle(key, handle) {
	const db = await openDb();
	await new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).put(handle, key);
		tx.oncomplete = resolve;
		tx.onerror = () => reject(tx.error);
	});
	db.close();
}

async function getHandle(key) {
	const db = await openDb();
	const handle = await new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readonly");
		const req = tx.objectStore(STORE).get(key);
		req.onsuccess = () => resolve(req.result ?? null);
		req.onerror = () => reject(req.error);
	});
	db.close();
	return handle;
}

async function deleteHandle(key) {
	const db = await openDb();
	await new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).delete(key);
		tx.oncomplete = resolve;
		tx.onerror = () => reject(tx.error);
	});
	db.close();
}

function handleStore(key) {
	return {
		save: (handle) => putHandle(key, handle),
		get: () => getHandle(key),
		clear: () => deleteHandle(key),
	};
}

export const rootHandle = handleStore("root");

const CUSTOM_KEY = "customs";
const LEGACY_CUSTOM_KEY = "custom";

export function newEntryId() {
	if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
	return `dir-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 用户记住的额外保存目录（content/ 之外的任意文件夹）。
 * 句柄存在 IndexedDB，名称由 handle.name 提供。
 */
export const customHandles = {
	async list() {
		const stored = await getHandle(CUSTOM_KEY);
		if (Array.isArray(stored)) return stored;
		const legacy = await getHandle(LEGACY_CUSTOM_KEY);
		if (!legacy) return [];
		const entries = [{ id: newEntryId(), handle: legacy }];
		await putHandle(CUSTOM_KEY, entries);
		await deleteHandle(LEGACY_CUSTOM_KEY);
		return entries;
	},
	async save(entries) {
		await putHandle(CUSTOM_KEY, entries);
	},
	async clear() {
		await deleteHandle(CUSTOM_KEY);
	},
};

/**
 * 把 showDirectoryPicker 的异常翻译成用户能看懂的提示。
 * 浏览器会拒绝把系统保护目录（如「下载」）交给扩展直接读写。
 */
export function describePickerError(err) {
	if (err?.name === "SecurityError" || err?.name === "NotAllowedError") {
		return "浏览器不允许扩展访问该目录；系统「下载」文件夹请改用保存位置里的「系统：下载目录」";
	}
	return err?.message ?? String(err);
}

export async function ensurePermission(handle, request = false) {
	const opts = { mode: "readwrite" };
	let state = await handle.queryPermission(opts);
	if (state === "granted") return true;
	if (!request) return false;
	state = await handle.requestPermission(opts);
	return state === "granted";
}

async function exists(dir, name) {
	try {
		await dir.getFileHandle(name, { create: false });
		return true;
	} catch (err) {
		if (err?.name === "NotFoundError") return false;
		throw err;
	}
}

function withSuffix(name, n) {
	return name.replace(/(\.md)$/i, `-${n}$1`);
}

/**
 * @param {FileSystemDirectoryHandle} root 用户选择的 content/ 目录
 * @param {string[]} segments 相对目录片段
 * @param {string} filename 已清洗的文件名（.md）
 * @param {string} content
 * @param {"rename"|"overwrite"|"skip"} conflict
 */
export async function writeMarkdown({ root, segments, filename, content, conflict = "rename" }) {
	let dir = root;
	for (const seg of segments) {
		dir = await dir.getDirectoryHandle(seg, { create: true });
	}

	let name = filename;
	const taken = await exists(dir, name);
	if (taken) {
		if (conflict === "skip") throw new Error(`文件已存在：${name}`);
		if (conflict === "rename") {
			let i = 2;
			while (await exists(dir, withSuffix(filename, i))) i++;
			name = withSuffix(filename, i);
		}
	}

	const file = await dir.getFileHandle(name, { create: true });
	const writable = await file.createWritable();
	await writable.write(content);
	await writable.close();

	return { filename: name, path: [...segments, name].join("/") };
}
