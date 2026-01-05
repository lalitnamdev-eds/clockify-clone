import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const tasksRouter = new Hono<{ Bindings: Env }>();

tasksRouter.use("*", withAuth);

// List tasks for a project
tasksRouter.get("/:workspaceId/projects/:projectId/tasks", async (c) => {
	const { workspaceId, projectId } = c.req.param();
	const { results } = await c.env.DB.prepare(
		`SELECT id, name, status, created_at as createdAt
       FROM tasks WHERE workspace_id = ? AND project_id = ? ORDER BY created_at DESC`
	)
		.bind(workspaceId, projectId)
		.all();
	return c.json({ tasks: results ?? [] });
});

// Create task for a project
tasksRouter.post("/:workspaceId/projects/:projectId/tasks", async (c) => {
	const { workspaceId, projectId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const name: string = body?.name ?? "New Task";
	const id = crypto.randomUUID();
	const now = new Date().toISOString();
	await c.env.DB.prepare(
		`INSERT INTO tasks (id, workspace_id, project_id, name, status, created_at)
       VALUES (?, ?, ?, ?, 'active', ?)`
	)
		.bind(id, workspaceId, projectId, name, now)
		.run();
	return c.json({ id, projectId, name, status: "active", createdAt: now });
});


