import type { Context, Next } from "hono";

// Auth delayed: inject a placeholder user for now
export async function withAuth(c: Context, next: Next) {
	c.set("user", { id: "anonymous" });
	await next();
}


