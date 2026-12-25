import { parseHTML } from "linkedom";
import { extractFromDocument } from "../content.js";

/** Node 侧：把 HTML 字符串提取成正文 Markdown 与元数据（供 skill / CLI 使用） */
export function extractFromHtml(html, url) {
	const { document } = parseHTML(html);
	const loc = new URL(url);
	return extractFromDocument(document, loc, "readability");
}
