import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const projectsRouter = new Hono<{ Bindings: Env }>();

projectsRouter.use("*", withAuth);

// List projects in a workspace
projectsRouter.get("/:workspaceId/projects", async (c) => {
	const { workspaceId } = c.req.param();
	const now = new Date().toISOString();
	const url = new URL(c.req.url);
	const includeArchived = url.searchParams.get("archived") === "1";
	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();
	const { results } = await c.env.DB.prepare(
		`SELECT p.id, p.workspace_id as workspaceId, p.name, p.color, p.created_at as createdAt,
            p.client_id as clientId, c.name as clientName, p.hourly_rate as hourlyRate, p.archived as archived, p.default_billable as defaultBillable
       FROM projects p
       LEFT JOIN clients c ON c.id = p.client_id
       WHERE p.workspace_id = ? AND (? OR p.archived = 0)
       ORDER BY p.created_at DESC`
	)
		.bind(workspaceId, includeArchived ? 1 : 0)
		.all();
	return c.json({ projects: results ?? [] });
});

// Create a project
projectsRouter.post("/:workspaceId/projects", async (c) => {
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const id = crypto.randomUUID();
	const now = new Date().toISOString();
	const name: string = body?.name ?? "New Project";
	const color: string = body?.color ?? "#3B82F6";
	const hourlyRate: number | null = body?.hourlyRate ?? null;
	const defaultBillable: boolean = body?.defaultBillable ?? true;
	let clientId: string | null = body?.clientId ?? null;
	const clientName: string | null = body?.clientName ?? null;
	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();
	// Create client if needed
	if (!clientId && clientName) {
		clientId = crypto.randomUUID();
		await c.env.DB.prepare(
			"INSERT INTO clients (id, workspace_id, name, created_at) VALUES (?, ?, ?, ?)"
		)
			.bind(clientId, workspaceId, clientName, now)
			.run();
	}
	await c.env.DB.prepare(
		"INSERT INTO projects (id, workspace_id, name, color, client_id, hourly_rate, default_billable, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
	)
		.bind(id, workspaceId, name, color, clientId, hourlyRate, defaultBillable ? 1 : 0, now)
		.run();
	return c.json({ id, workspaceId, name, color, clientId, clientName, hourlyRate, defaultBillable, createdAt: now });
});

// Update a project
projectsRouter.put("/:workspaceId/projects/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const updates: string[] = [];
	const values: any[] = [];
	const map: Record<string, string> = {
		name: "name",
		color: "color",
		clientId: "client_id",
		hourlyRate: "hourly_rate",
		archived: "archived",
		defaultBillable: "default_billable",
	};
	for (const [k, col] of Object.entries(map)) {
		if (body[k] !== undefined) {
			updates.push(`${col} = ?`);
			values.push(body[k]);
		}
	}
	if (updates.length === 0) return c.json({ updated: false }, 400);
	values.push(id, workspaceId);
	await c.env.DB.prepare(
		`UPDATE projects SET ${updates.join(", ")} WHERE id = ? AND workspace_id = ?`
	)
		.bind(...values)
		.run();
	return c.json({ updated: true, id });
});

// Delete a project
projectsRouter.delete("/:workspaceId/projects/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	// Detach references first to avoid FK issues
	// 1) Remove tasks under this project
	await c.env.DB.prepare(
		`DELETE FROM tasks WHERE workspace_id = ? AND project_id = ?`
	).bind(workspaceId, id).run();
	// 2) Null out project_id on time entries that referenced this project
	await c.env.DB.prepare(
		`UPDATE time_entries SET project_id = NULL WHERE workspace_id = ? AND project_id = ?`
	).bind(workspaceId, id).run();
	// 3) Delete the project itself
	await c.env.DB.prepare(
		"DELETE FROM projects WHERE id = ? AND workspace_id = ?"
	)
		.bind(id, workspaceId)
		.run();
	return c.json({ deleted: true, id });
});


