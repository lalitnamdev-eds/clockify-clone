import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const settingsRouter = new Hono<{ Bindings: Env }>();
settingsRouter.use("*", withAuth);

settingsRouter.get("/:workspaceId/settings", async (c) => {
	const { workspaceId } = c.req.param();
	const row = await c.env.DB.prepare(
		`SELECT require_project as requireProject, require_tag as requireTag, require_description as requireDescription
     FROM workspace_settings WHERE workspace_id = ?`
	)
		.bind(workspaceId)
		.first();
	return c.json(row || { requireProject: 0, requireTag: 0, requireDescription: 0 });
});

settingsRouter.post("/:workspaceId/settings", async (c) => {
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const now = new Date().toISOString();
	const flags = {
		requireProject: body?.requireProject ? 1 : 0,
		requireTag: body?.requireTag ? 1 : 0,
		requireDescription: body?.requireDescription ? 1 : 0,
	};
	await c.env.DB.prepare(
		`INSERT INTO workspace_settings (workspace_id, require_project, require_tag, require_description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(workspace_id) DO UPDATE SET
         require_project = excluded.require_project,
         require_tag = excluded.require_tag,
         require_description = excluded.require_description,
         updated_at = excluded.updated_at`
	)
		.bind(workspaceId, flags.requireProject, flags.requireTag, flags.requireDescription, now, now)
		.run();
	return c.json({ ok: true, updatedAt: now, ...flags });
});


