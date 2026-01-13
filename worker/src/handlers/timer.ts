import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const timerRouter = new Hono<{ Bindings: Env; Variables: { user: any } }>();

timerRouter.use("*", withAuth);

// Get current active timer for user
timerRouter.get("/:workspaceId/timer/current", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	// Ensure workspace exists for FK integrity
	const nowIso = new Date().toISOString();
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, nowIso)
		.run();
	const tagSubquery = `(
		SELECT GROUP_CONCAT(t.id || '||' || t.name, ';;')
		FROM tags t
		JOIN time_entry_tags tet ON tet.tag_id = t.id
		WHERE tet.time_entry_id = te.id
	) as tags`;

	const { results } = await c.env.DB.prepare(
		`SELECT id, start_time as startTime, description, project_id as projectId, ${tagSubquery}, is_billable as isBillable, COALESCE(break_duration, 0) as breakDuration
       FROM time_entries te
       WHERE workspace_id = ? AND user_id = ? AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`
	)
		.bind(workspaceId, user?.id ?? null)
		.all();
	const activeRaw: any = results && results.length > 0 ? results[0] : null;

	const active = activeRaw ? {
		...activeRaw,
		tags: activeRaw.tags ? activeRaw.tags.split(";;").map((t: string) => {
			const [id, name] = t.split("||");
			return { id, name };
		}) : []
	} : null;

	return c.json({
		workspaceId,
		userId: user?.id ?? null,
		status: active ? "active" : "stopped",
		activeEntry: active,
	});
});

// Start a new timer
timerRouter.post("/:workspaceId/timer/start", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const description: string = body?.description ?? "";
	const projectId: string | null = body?.projectId ?? null;
	const taskId: string | null = body?.taskId ?? null;
	const tags: string[] = Array.isArray(body?.tags) ? body.tags : [];
	const isBillable: boolean = body?.isBillable ?? true;
	// Use client-provided start time if valid, otherwise server time
	let now = new Date().toISOString();
	if (body?.startedAt) {
		const clientDate = new Date(body.startedAt);
		if (Number.isFinite(clientDate.getTime())) {
			now = clientDate.toISOString();
		}
	}
	const id = crypto.randomUUID();
	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();
	// Auto-stop other active timers for this user (subtracting any break duration)
	await c.env.DB.prepare(
		`UPDATE time_entries
      SET end_time = ?,
          duration = CAST((strftime('%s', ?) - strftime('%s', start_time)) AS INTEGER) - COALESCE(break_duration, 0),
          duration_seconds = CAST((strftime('%s', ?) - strftime('%s', start_time)) AS INTEGER) - COALESCE(break_duration, 0),
          status = 'stopped',
          updated_at = ?
      WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
	)
		.bind(now, now, now, now, workspaceId, user?.id ?? null)
		.run();
	await c.env.DB.prepare(
		`INSERT INTO time_entries (id, workspace_id, user_id, project_id, task_id, description, is_billable, start_time, status, source, duration_seconds, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 'timer', 0, ?, ?)`
	)
		.bind(id, workspaceId, user?.id ?? null, projectId, taskId, description, isBillable ? 1 : 0, now, now, now)
		.run();

	// Sync tags
	if (tags.length > 0) {
		for (const tagId of tags) {
			await c.env.DB.prepare(
				"INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
			).bind(id, tagId).run();
		}
	}
	return c.json({ id, workspaceId, userId: user?.id ?? null, status: "active", startedAt: now, projectId, description, tags, isBillable });
});

// Pause timer (MVP no-op; returns paused)
timerRouter.post("/:workspaceId/timer/pause", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const nowIso = new Date().toISOString();
	// Find active
	const active = await c.env.DB.prepare(
		`SELECT id FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'active'
       ORDER BY created_at DESC LIMIT 1`
	)
		.bind(workspaceId, user?.id ?? null)
		.first<{ id: string }>();
	if (!active) return c.json({ error: "No active timer" }, 400);
	// Insert pause segment
	const pid = crypto.randomUUID();
	await c.env.DB.prepare(
		`INSERT INTO time_entry_pauses (id, time_entry_id, start_time, created_at) VALUES (?, ?, ?, ?)`
	)
		.bind(pid, active.id, nowIso, nowIso)
		.run();
	// Mark entry paused
	await c.env.DB.prepare(
		`UPDATE time_entries SET status = 'paused', updated_at = ? WHERE id = ?`
	).bind(nowIso, active.id).run();
	return c.json({ workspaceId, status: "paused", id: active.id, pausedAt: nowIso });
});

// Resume timer (MVP no-op; returns active)
timerRouter.post("/:workspaceId/timer/resume", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const now = new Date();
	const nowIso = now.toISOString();
	// Find paused entry
	const paused = await c.env.DB.prepare(
		`SELECT id FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'paused'
       ORDER BY created_at DESC LIMIT 1`
	)
		.bind(workspaceId, user?.id ?? null)
		.first<{ id: string }>();
	if (!paused) return c.json({ error: "No paused timer" }, 400);
	// Close latest pause without end_time
	const seg = await c.env.DB.prepare(
		`SELECT id, start_time as startTime FROM time_entry_pauses WHERE time_entry_id = ? AND end_time IS NULL
       ORDER BY start_time DESC LIMIT 1`
	)
		.bind(paused.id)
		.first<{ id: string; startTime: string }>();
	if (seg) {
		const start = new Date(seg.startTime).getTime();
		const dur = Math.max(0, Math.floor((now.getTime() - start) / 1000));
		await c.env.DB.prepare(
			`UPDATE time_entry_pauses SET end_time = ? WHERE id = ?`
		).bind(nowIso, seg.id).run();
		// Add to break_duration
		await c.env.DB.prepare(
			`UPDATE time_entries SET break_duration = COALESCE(break_duration,0) + ?, updated_at = ? WHERE id = ?`
		).bind(dur, nowIso, paused.id).run();
	}
	// Mark active
	await c.env.DB.prepare(
		`UPDATE time_entries SET status = 'active', updated_at = ? WHERE id = ?`
	).bind(nowIso, paused.id).run();
	return c.json({ workspaceId, status: "active", id: paused.id, resumedAt: nowIso });
});

// Stop the latest active timer for the user
timerRouter.post("/:workspaceId/timer/stop", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	// Use client-provided end time if valid, otherwise server time
	let now = new Date();
	if (body?.endedAt) {
		const clientDate = new Date(body.endedAt);
		if (Number.isFinite(clientDate.getTime())) {
			now = clientDate;
		}
	}
	const nowIso = now.toISOString();
	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, nowIso)
		.run();

	// Load workspace settings for required fields
	const settings = await c.env.DB.prepare(
		`SELECT require_project as requireProject, require_tag as requireTag, require_description as requireDescription
     FROM workspace_settings WHERE workspace_id = ?`
	)
		.bind(workspaceId)
		.first<{ requireProject: number; requireTag: number; requireDescription: number }>();

	// Find active entry
	const { results } = await c.env.DB.prepare(
		`SELECT id, start_time as startTime, project_id as projectId, description, tags, COALESCE(break_duration,0) as breakDuration
     FROM time_entries
     WHERE workspace_id = ? AND user_id = ? AND status = 'active'
     ORDER BY created_at DESC LIMIT 1`
	)
		.bind(workspaceId, user?.id ?? null)
		.all();
	if (!results || results.length === 0) {
		return c.json({ workspaceId, userId: user?.id ?? null, status: "stopped", updated: false });
	}
	const entry = results[0] as { id: string; startTime: string; projectId: string | null; description: string | null; tags?: string | null; breakDuration: number };

	// Required field validation
	if (settings) {
		if (settings.requireProject && !entry.projectId) {
			return c.json({ error: "Project is required" }, 400);
		}
		if (settings.requireDescription && (!entry.description || entry.description.trim().length === 0)) {
			return c.json({ error: "Description is required" }, 400);
		}
		if (settings.requireTag) {
			const tagCount = await c.env.DB.prepare(
				"SELECT COUNT(*) as count FROM time_entry_tags WHERE time_entry_id = ?"
			).bind(entry.id).first<{ count: number }>();
			if (!tagCount || tagCount.count === 0) {
				return c.json({ error: "At least one tag is required" }, 400);
			}
		}
	}

	const start = new Date(entry.startTime).getTime();
	const breakDur = entry.breakDuration ? Number(entry.breakDuration) : 0;
	const duration = Math.max(0, Math.floor((now.getTime() - start) / 1000) - (isNaN(breakDur) ? 0 : breakDur));

	await c.env.DB.prepare(
		`UPDATE time_entries
      SET end_time = ?, duration = ?, duration_seconds = ?, status = 'stopped', updated_at = ?
       WHERE id = ?`
	)
		.bind(nowIso, duration, duration, nowIso, entry.id)
		.run();

	return c.json({
		workspaceId,
		userId: user?.id ?? null,
		status: "stopped",
		id: entry.id,
		endedAt: nowIso,
		duration,
		updated: true,
	});
});

// Update running or stopped timer meta fields or start time
timerRouter.post("/:workspaceId/timer/update", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const entryId: string | undefined = body?.timeEntryId;
	const nowIso = new Date().toISOString();
	if (!entryId) {
		return c.json({ error: "timeEntryId is required" }, 400);
	}
	const current = await c.env.DB.prepare(
		`SELECT id, start_time as startTime, end_time as endTime
     FROM time_entries WHERE id = ? AND workspace_id = ? AND user_id = ?`
	)
		.bind(entryId, workspaceId, user?.id ?? null)
		.first<{ id: string; startTime: string; endTime: string | null }>();
	if (!current) {
		return c.json({ error: "Not found" }, 404);
	}
	const updates: string[] = [];
	const values: any[] = [];
	const map = {
		description: "description",
		projectId: "project_id",
		taskId: "task_id",
		isBillable: "is_billable",
	};
	for (const [k, col] of Object.entries(map)) {
		if (body[k] !== undefined) {
			updates.push(`${col} = ?`);
			values.push(body[k]);
		}
	}

	if (body.tags !== undefined) {
		const tagIds = Array.isArray(body.tags) ? body.tags : [];
		await c.env.DB.prepare("DELETE FROM time_entry_tags WHERE time_entry_id = ?").bind(entryId).run();
		for (const tid of tagIds) {
			await c.env.DB.prepare("INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)")
				.bind(entryId, tid).run();
		}
	}

	// start time adjust
	if (body?.newStartTime) {
		const newStart = new Date(body.newStartTime);
		if (!Number.isFinite(newStart.getTime())) {
			return c.json({ error: "Invalid newStartTime" }, 400);
		}
		updates.push("start_time = ?");
		values.push(newStart.toISOString());
		// recompute duration if ended
		if (current.endTime) {
			const dur = Math.max(0, Math.floor((new Date(current.endTime).getTime() - newStart.getTime()) / 1000));
			updates.push("duration = ?", "duration_seconds = ?");
			values.push(dur, dur);
		}
	}
	updates.push("updated_at = ?");
	values.push(nowIso);
	values.push(entryId);
	await c.env.DB.prepare(
		`UPDATE time_entries SET ${updates.join(", ")} WHERE id = ?`
	)
		.bind(...values)
		.run();
	return c.json({ updated: true, id: entryId, updatedAt: nowIso });
});
