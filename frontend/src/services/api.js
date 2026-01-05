import { API_BASE_URL } from "../utils/constants";

async function request(path, options = {}) {
	const res = await fetch(`${API_BASE_URL}${path}`, {
		headers: { "Content-Type": "application/json", ...(options.headers || {}) },
		...options,
	});
	if (!res.ok) {
		const text = await res.text().catch(() => "");
		throw new Error(text || `HTTP ${res.status}`);
	}
	const contentType = res.headers.get("content-type") || "";
	if (contentType.includes("application/json")) {
		return res.json();
	}
	return res.text();
}

export const api = {
	get: (path) => request(path),
	post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
	put: (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) }),
	delete: (path) => request(path, { method: "DELETE" }),
};


