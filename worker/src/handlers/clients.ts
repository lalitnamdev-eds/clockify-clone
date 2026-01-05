import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const clientsRouter = new Hono<{ Bindings: Env }>();

clientsRouter.use("*", withAuth);

clientsRouter.get("/:workspaceId/clients", async (c) => {
	const { workspaceId } = c.req.param();
	const url = new URL(c.req.url);
	const includeArchived = url.searchParams.get("archived") === "1";
	const now = new Date().toISOString();
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();
	const { results } = await c.env.DB.prepare(
		`SELECT id, name, created_at as createdAt, archived
       FROM clients WHERE workspace_id = ? AND (? OR archived = 0)
       ORDER BY name ASC`
	)
		.bind(workspaceId, includeArchived ? 1 : 0)
		.all();
	return c.json({ clients: results ?? [] });
});

clientsRouter.post("/:workspaceId/clients", async (c) => {
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const name: string = body?.name;
	if (!name || name.trim().length === 0) {
		return c.json({ error: "name is required" }, 400);
	}
	const id = crypto.randomUUID();
	const now = new Date().toISOString();
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();
	await c.env.DB.prepare(
		"INSERT INTO clients (id, workspace_id, name, created_at) VALUES (?, ?, ?, ?)"
	)
		.bind(id, workspaceId, name, now)
		.run();
	return c.json({ id, name, createdAt: now });
});

clientsRouter.put("/:workspaceId/clients/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const name: string | undefined = body?.name;
	if (!name || name.trim().length === 0) {
		return c.json({ error: "name is required" }, 400);
	}
	await c.env.DB.prepare(
		"UPDATE clients SET name = ? WHERE id = ? AND workspace_id = ?"
	)
		.bind(name.trim(), id, workspaceId)
		.run();
	return c.json({ id, name });
});

clientsRouter.delete("/:workspaceId/clients/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	await c.env.DB.prepare(
		"DELETE FROM clients WHERE id = ? AND workspace_id = ?"
	)
		.bind(id, workspaceId)
		.run();
	return c.json({ deleted: true, id });
});


