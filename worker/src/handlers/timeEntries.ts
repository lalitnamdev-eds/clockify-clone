import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const timeEntriesRouter = new Hono<{ Bindings: Env; Variables: { user: any } }>();

timeEntriesRouter.use("*", withAuth);

async function getEntryTags(db: any, entryId: string) {
	const { results } = await db.prepare(
		"SELECT t.id, t.name FROM tags t JOIN time_entry_tags tet ON tet.tag_id = t.id WHERE tet.time_entry_id = ?"
	).bind(entryId).all();
	return results ?? [];
}

// Calendar view entries (day/week)
timeEntriesRouter.get("/:workspaceId/calendar", async (c) => {
	const { workspaceId } = c.req.param();
	const url = new URL(c.req.url);
	const startParam = url.searchParams.get("start");
	const endParam = url.searchParams.get("end");
	const now = new Date().toISOString();

	if (!startParam || !endParam) {
		return c.json({ error: "start and end query parameters are required (YYYY-MM-DD)" }, 400);
	}

	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();

	const startIso = new Date(startParam + "T00:00:00.000Z").toISOString();
	const endIso = new Date(endParam + "T23:59:59.999Z").toISOString();

	const tagSubquery = `(
		SELECT GROUP_CONCAT(t.id || '||' || t.name, ';;')
		FROM tags t
		JOIN time_entry_tags tet ON tet.tag_id = t.id
		WHERE tet.time_entry_id = te.id
	) as tags`;

	const stmt = c.env.DB.prepare(
		`SELECT te.id as id,
            te.workspace_id as workspaceId,
            te.user_id as userId,
            te.project_id as projectId,
            p.name as projectName,
            p.color as projectColor,
            te.description as description,
            ${tagSubquery},
            te.is_billable as isBillable,
            te.start_time as startTime,
            te.end_time as endTime,
            COALESCE(te.duration_seconds, te.duration) as duration,
            te.status as status,
            te.source as source,
            te.created_at as createdAt,
            te.updated_at as updatedAt
         FROM time_entries te
         LEFT JOIN projects p ON p.id = te.project_id
         WHERE te.workspace_id = ? AND te.start_time >= ? AND te.start_time <= ?
         ORDER BY te.start_time ASC`
	).bind(workspaceId, startIso, endIso);

	const { results } = await stmt.all();
	const processed = (results ?? []).map((r: any) => ({
		...r,
		tags: r.tags ? r.tags.split(";;").map((t: string) => {
			const [id, name] = t.split("||");
			return { id, name };
		}) : []
	}));

	return c.json({ timeEntries: processed });
});

// List time entries in a workspace (latest first)
timeEntriesRouter.get("/:workspaceId/time-entries", async (c) => {
	const { workspaceId } = c.req.param();
	const url = new URL(c.req.url);
	const mode = url.searchParams.get("mode");
	const date = url.searchParams.get("date");
	const now = new Date().toISOString();
	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();
	const tagSubquery = `(
		SELECT GROUP_CONCAT(t.id || '||' || t.name, ';;')
		FROM tags t
		JOIN time_entry_tags tet ON tet.tag_id = t.id
		WHERE tet.time_entry_id = te.id
	) as tags`;

	let stmt;
	if (mode === "tracker" && date) {
		const start = new Date(date + "T00:00:00.000Z").toISOString();
		const end = new Date(date + "T23:59:59.999Z").toISOString();
		stmt = c.env.DB.prepare(
			`SELECT te.id as id,
            te.workspace_id as workspaceId,
            te.user_id as userId,
            te.project_id as projectId,
            p.name as projectName,
            te.description as description,
            ${tagSubquery},
            te.is_billable as isBillable,
            te.start_time as startTime,
            te.end_time as endTime,
            te.duration_seconds as durationSeconds,
            COALESCE(te.duration_seconds, te.duration) as duration,
            te.status as status,
            te.source as source,
            te.created_at as createdAt,
            te.updated_at as updatedAt
         FROM time_entries te
         LEFT JOIN projects p ON p.id = te.project_id
         WHERE te.workspace_id = ? AND te.start_time >= ? AND te.start_time <= ?
         ORDER BY te.start_time ASC`
		).bind(workspaceId, start, end);
	} else {
		// Optional filters
		const start = url.searchParams.get("start") ? new Date(url.searchParams.get("start") + "T00:00:00.000Z").toISOString() : null;
		const end = url.searchParams.get("end") ? new Date(url.searchParams.get("end") + "T23:59:59.999Z").toISOString() : null;
		const projectId = url.searchParams.get("projectId");
		const clientId = url.searchParams.get("clientId");
		const tag = url.searchParams.get("tag");
		let where = "te.workspace_id = ?";
		const binds: any[] = [workspaceId];
		if (start) { where += " AND te.start_time >= ?"; binds.push(start); }
		if (end) { where += " AND te.start_time <= ?"; binds.push(end); }
		if (projectId) { where += " AND te.project_id = ?"; binds.push(projectId); }
		if (clientId) { where += " AND p.client_id = ?"; binds.push(clientId); }
		if (tag) {
			where += " AND EXISTS (SELECT 1 FROM time_entry_tags tet JOIN tags t ON tet.tag_id = t.id WHERE tet.time_entry_id = te.id AND t.name = ?)";
			binds.push(tag);
		}
		stmt = c.env.DB.prepare(
			`SELECT te.id as id,
            te.workspace_id as workspaceId,
            te.user_id as userId,
            te.project_id as projectId,
            p.name as projectName,
            te.description as description,
            ${tagSubquery},
            te.is_billable as isBillable,
            te.start_time as startTime,
            te.end_time as endTime,
            COALESCE(te.duration_seconds, te.duration) as duration,
            te.status as status,
            te.source as source,
            te.created_at as createdAt,
            te.updated_at as updatedAt
         FROM time_entries te
         LEFT JOIN projects p ON p.id = te.project_id
         WHERE ${where}
         ORDER BY te.start_time DESC`
		).bind(...binds);
	}
	const { results } = await stmt.all();

	const processed = (results ?? []).map((r: any) => ({
		...r,
		tags: r.tags ? r.tags.split(";;").map((t: string) => {
			const [id, name] = t.split("||");
			return { id, name };
		}) : []
	}));

	return c.json({ timeEntries: processed });
});

// Create manual time entry
timeEntriesRouter.post("/:workspaceId/time-entries", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const body: any = await c.req.json().catch(() => ({}));
	const id = crypto.randomUUID();
	const now = new Date().toISOString();
	const startTime: string = body?.startTime ?? now;
	const endTime: string | null = body?.endTime ?? now;
	const description: string = body?.description ?? "";
	const projectId: string | null = body?.projectId ?? null;
	const rawTags = Array.isArray(body?.tags) ? body.tags : [];
	const tags: string[] = rawTags.map((t: any) => (typeof t === "object" && t !== null ? t.id : t));
	const isBillable: boolean = body?.isBillable ?? true;

	let duration: number | null = null;
	if (startTime && endTime) {
		const startDate = new Date(startTime);
		const endDate = new Date(endTime);
		if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime())) {
			return c.json({ error: "Invalid startTime or endTime" }, 400);
		}
		if (endDate.getTime() <= startDate.getTime()) {
			return c.json({ error: "endTime must be after startTime" }, 400);
		}
		duration = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);
	}

	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now)
		.run();

	await c.env.DB.prepare(
		`INSERT INTO time_entries
         (id, workspace_id, user_id, project_id, description, is_billable, start_time, end_time, duration, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'stopped', ?, ?)`
	)
		.bind(
			id,
			workspaceId,
			user?.id ?? null,
			projectId,
			description,
			isBillable ? 1 : 0,
			startTime,
			endTime,
			duration,
			now,
			now
		)
		.run();

	// Sync Tags
	if (tags.length > 0) {
		for (const tagId of tags) {
			await c.env.DB.prepare(
				"INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
			).bind(id, tagId).run();
		}
	}

	return c.json({
		id,
		workspaceId,
		userId: user?.id ?? null,
		projectId,
		description,
		tags: await getEntryTags(c.env.DB, id),
		isBillable,
		startTime,
		endTime,
		duration,
		status: "stopped",
		source: "manual",
		createdAt: now,
		updatedAt: now,
	});
});

// Recent suggestions: last distinct description+project+tags for the user
timeEntriesRouter.get("/:workspaceId/time-entries/recent", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const url = new URL(c.req.url);
	const limit = Math.min(50, parseInt(url.searchParams.get("limit") || "20", 10) || 20);
	const { results } = await c.env.DB.prepare(
		`SELECT description, project_id as projectId, tags
       FROM time_entries
       WHERE workspace_id = ? AND user_id = ?
       ORDER BY created_at DESC
       LIMIT 200`
	)
		.bind(workspaceId, user?.id ?? null)
		.all();
	const seen = new Set<string>();
	const unique: any[] = [];
	for (const r of results || []) {
		const key = JSON.stringify([r.description || "", r.projectId || "", r.tags || ""]);
		if (!seen.has(key)) {
			seen.add(key);
			unique.push(r);
			if (unique.length >= limit) break;
		}
	}
	return c.json({ suggestions: unique });
});

async function duplicateTimeEntry(
	c: any,
	workspaceId: string,
	id: string,
	user: { id: string } | undefined
) {
	const nowIso = new Date().toISOString();

	const src = await c.env.DB
		.prepare(
			`SELECT id,
				workspace_id as workspaceId,
				user_id as userId,
				project_id as projectId,
				description,
				tags,
				is_billable as isBillable,
				start_time as startTime,
				end_time as endTime,
				duration_seconds as durationSeconds,
				duration,
				status,
				source,
				created_at as createdAt,
				updated_at as updatedAt
		 FROM time_entries
		 WHERE id = ? AND workspace_id = ? AND user_id IS ?`
		)
		.bind(id, workspaceId, user?.id ?? null)
		.first(); // ❌ NO generics here

	if (!src) {
		return { status: 404, body: { error: "Not found" } };
	}

	// ✅ Cast AFTER fetch
	const entry = src as {
		userId: string;
		projectId: string | null;
		description: string | null;
		tags: string | null;
		isBillable: number;
		startTime: string | null;
		endTime: string | null;
		durationSeconds?: number;
		duration?: number;
		status?: string;
		source?: string;
	};

	if (!entry.startTime || !entry.endTime) {
		return { status: 400, body: { error: "Cannot duplicate running/invalid entry" } };
	}

	const duration =
		entry.durationSeconds ??
		entry.duration ??
		Math.max(
			0,
			Math.floor(
				(new Date(entry.endTime).getTime() -
					new Date(entry.startTime).getTime()) / 1000
			)
		);

	// Load source tags
	const entryTags = await getEntryTags(c.env.DB, id);

	const newId = crypto.randomUUID();

	await c.env.DB
		.prepare(
			`INSERT INTO time_entries
		 (id, workspace_id, user_id, project_id, description, is_billable,
		  start_time, end_time, duration, duration_seconds, status, source,
		  created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(
			newId,
			workspaceId,
			entry.userId,
			entry.projectId,
			entry.description || "",
			entry.isBillable ? 1 : 0,
			entry.startTime,
			entry.endTime,
			duration,
			duration,
			entry.status || "stopped",
			entry.source || "manual",
			nowIso,
			nowIso
		)
		.run();

	// Sync Tags for new entry
	for (const t of entryTags) {
		await c.env.DB.prepare(
			"INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
		).bind(newId, t.id).run();
	}

	return {
		status: 200,
		body: {
			id: newId,
			workspaceId,
			userId: entry.userId,
			projectId: entry.projectId,
			description: entry.description || "",
			tags: entryTags,
			isBillable: !!entry.isBillable,
			startTime: entry.startTime,
			endTime: entry.endTime,
			duration,
			status: entry.status || "stopped",
			source: entry.source || "manual",
			createdAt: nowIso,
			updatedAt: nowIso,
		},
	};
}


// Duplicate a time entry (legacy copy endpoint)
timeEntriesRouter.post("/:workspaceId/time-entries/:id/copy", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId, id } = c.req.param();
	const result = await duplicateTimeEntry(c, workspaceId, id, user);
	return c.json(result.body, { status: result.status as any });
});

// Duplicate a time entry (new duplicate alias)
timeEntriesRouter.post("/:workspaceId/time-entries/:id/duplicate", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId, id } = c.req.param();
	const result = await duplicateTimeEntry(c, workspaceId, id, user);
	return c.json(result.body, { status: result.status as any });
});

// Continue a stopped time entry by creating a new active log with same meta
timeEntriesRouter.post("/:workspaceId/time-entries/:id/continue", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId, id } = c.req.param();
	const now = new Date();
	const nowIso = now.toISOString();

	// Stop any other active entry for this user in this workspace
	const active = await c.env.DB.prepare(
		`SELECT id, start_time as startTime, COALESCE(break_duration,0) as breakDuration
     FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'active'
     ORDER BY created_at DESC LIMIT 1`
	).bind(workspaceId, user?.id ?? null).first<{ id: string; startTime: string; breakDuration: number }>();
	if (active) {
		const started = new Date(active.startTime).getTime();
		let dur = Math.max(0, Math.floor((now.getTime() - started) / 1000) - (active.breakDuration || 0));
		await c.env.DB.prepare(
			`UPDATE time_entries SET end_time = ?, duration = ?, duration_seconds = ?, status = 'stopped', updated_at = ?
       WHERE id = ?`
		).bind(nowIso, dur, dur, nowIso, active.id).run();
	}

	// Load source entry metadata
	const entry = await c.env.DB.prepare(
		`SELECT id, project_id as projectId, description, tags, is_billable as isBillable
     FROM time_entries WHERE id = ? AND workspace_id = ? AND user_id = ?`
	).bind(id, workspaceId, user?.id ?? null).first<{ id: string; projectId: string | null; description: string | null; tags: string | null; isBillable: number | null }>();

	if (!entry) return c.json({ error: "Not found" }, 404);

	// Create a NEW active time entry with same meta
	const newId = crypto.randomUUID();
	await c.env.DB.prepare(
		`INSERT INTO time_entries
       (id, workspace_id, user_id, project_id, description, is_billable, start_time, status, source, duration_seconds, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'timer', 0, ?, ?)`
	).bind(
		newId,
		workspaceId,
		user?.id ?? null,
		entry.projectId,
		entry.description || "",
		(entry.isBillable ?? 1) ? 1 : 0,
		nowIso,
		nowIso,
		nowIso
	).run();

	// Sync Tags for new entry (from source)
	const srcTags = await getEntryTags(c.env.DB, id);
	for (const t of srcTags) {
		await c.env.DB.prepare(
			"INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
		).bind(newId, t.id).run();
	}

	return c.json({ id: newId, status: "active", startedAt: nowIso, continuedFrom: id, tags: srcTags });
});
// Split a time entry at a specific time (HH:MM or ISO)
timeEntriesRouter.post("/:workspaceId/time-entries/:id/split", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId, id } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const at: string | undefined = body?.splitAt ?? body?.at;
	if (!at) return c.json({ error: "split time 'splitAt' is required" }, 400);
	const src = await c.env.DB.prepare(
		`SELECT *
       FROM time_entries WHERE id = ? AND workspace_id = ? AND user_id IS ?`
	)
		.bind(id, workspaceId, user?.id ?? null)
		.first<any>();
	if (!src) return c.json({ error: "Not found" }, 404);
	if (!src.start_time || !src.end_time) return c.json({ error: "Cannot split running/invalid entry" }, 400);
	let splitIso: string;
	if (at.includes(":") && at.length <= 5) {
		// HH:MM on same day as start_time
		const day = src.start_time.slice(0, 10);
		splitIso = new Date(`${day}T${at}:00.000Z`).toISOString();
	} else {
		const d = new Date(at);
		if (!Number.isFinite(d.getTime())) return c.json({ error: "Invalid 'at' format" }, 400);
		splitIso = d.toISOString();
	}
	const splitTs = new Date(splitIso).getTime();
	const startTs = new Date(src.start_time).getTime();
	const endTs = new Date(src.end_time).getTime();
	if (!(splitTs > startTs && splitTs < endTs)) return c.json({ error: "Split must be between start and end" }, 400);
	const firstDur = Math.floor((splitTs - startTs) / 1000);
	const secondDur = Math.floor((endTs - splitTs) / 1000);
	const nowIso = new Date().toISOString();

	// Keep a copy of original values for rollback
	const originalEnd = src.end_time;
	const originalDuration = src.duration;
	const originalDurationSeconds = src.duration_seconds ?? src.duration ?? null;

	const db = c.env.DB;

	try {
		// Update first
		await db
			.prepare(
				`UPDATE time_entries SET end_time = ?, duration = ?, duration_seconds = ?, updated_at = ? WHERE id = ?`
			)
			.bind(splitIso, firstDur, firstDur, nowIso, id)
			.run();

		// Insert second
		const newId = crypto.randomUUID();
		await db
			.prepare(
				`INSERT INTO time_entries
       (id, workspace_id, user_id, project_id, description, is_billable, start_time, end_time, duration, duration_seconds, status, source, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stopped', 'manual', ?, ?)`
			)
			.bind(
				newId,
				workspaceId,
				src.user_id,
				src.project_id,
				src.description || "",
				src.is_billable ? 1 : 0,
				splitIso,
				src.end_time,
				secondDur,
				secondDur,
				nowIso,
				nowIso
			)
			.run();

		const srcTags = await getEntryTags(db, id);
		for (const t of srcTags) {
			await db.prepare(
				"INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
			).bind(newId, t.id).run();
		}

		return c.json(
			{
				first: {
					id,
					workspaceId,
					userId: src.user_id,
					projectId: src.project_id,
					description: src.description || "",
					tags: srcTags,
					isBillable: !!src.is_billable,
					startTime: src.start_time,
					endTime: splitIso,
					duration: firstDur,
					status: src.status || "stopped",
					source: src.source || "manual",
					createdAt: src.created_at,
					updatedAt: nowIso,
				},
				second: {
					id: newId,
					workspaceId,
					userId: src.user_id,
					projectId: src.project_id,
					description: src.description || "",
					tags: srcTags,
					isBillable: !!src.is_billable,
					startTime: splitIso,
					endTime: src.end_time,
					duration: secondDur,
					status: "stopped",
					source: "manual",
					createdAt: nowIso,
					updatedAt: nowIso,
				},
			},
			{ status: 200 }
		);
	} catch (err) {
		// Best-effort rollback
		try {
			await db
				.prepare(
					`UPDATE time_entries SET end_time = ?, duration = ?, duration_seconds = ?, updated_at = ? WHERE id = ?`
				)
				.bind(originalEnd, originalDuration, originalDurationSeconds, nowIso, id)
				.run();
		} catch {
			// ignore rollback failure
		}
		console.error(err);
		return c.json({ error: "Failed to split entry" }, 500);
	}
});

// Manual mode endpoint accepting flexible fields
timeEntriesRouter.post("/:workspaceId/time-entries/manual", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	const { workspaceId } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const now = new Date();
	const id = crypto.randomUUID();
	// Ensure workspace exists
	await c.env.DB.prepare(
		"INSERT OR IGNORE INTO workspaces (id, name, created_at) VALUES (?, ?, ?)"
	)
		.bind(workspaceId, workspaceId, now.toISOString())
		.run();

	const description: string = body?.description ?? "";
	const projectId: string | null = body?.projectId ?? null;
	const taskId: string | null = body?.taskId ?? null;
	const rawTags = Array.isArray(body?.tags) ? body.tags : [];
	const tags: string[] = rawTags.map((t: any) => (typeof t === "object" && t !== null ? t.id : t));
	const isBillable: boolean = body?.isBillable ?? true;
	const dateStr: string | undefined = body?.date; // YYYY-MM-DD expected UTC for now
	const startTimeStr: string | undefined = body?.startTime;
	const endTimeStr: string | undefined = body?.endTime;
	const durationString: string | undefined = body?.durationString;

	let startIso: string | null = null;
	let endIso: string | null = null;
	let durationSeconds: number | null = null;

	function parseDuration(d: string): number | null {
		const s = d.trim();
		if (!s) return null;
		if (s.endsWith("h")) {
			const h = parseFloat(s.slice(0, -1));
			return Number.isFinite(h) ? Math.round(h * 3600) : null;
		}
		if (s.includes(":")) {
			const parts = s.split(":");
			const hh = parseInt(parts[0] || "0", 10) || 0;
			const mm = parseInt(parts[1] || "0", 10) || 0;
			const ss = parseInt(parts[2] || "0", 10) || 0;
			return hh * 3600 + mm * 60 + ss;
		}
		// decimal hours like .5 or 2.5
		const dec = parseFloat(s);
		if (Number.isFinite(dec)) {
			return Math.round(dec * 3600);
		}
		return null;
	}

	// Helper to safely parse ISO or construct from date+time (treating as UTC if constructing)
	const toIso = (datePart: string | undefined, timePart: string | undefined): string | null => {
		if (timePart && timePart.includes("T") && timePart.endsWith("Z")) return timePart;
		if (datePart && timePart) return new Date(`${datePart}T${timePart}:00.000Z`).toISOString();
		return null;
	};

	if (startTimeStr && endTimeStr) {
		startIso = toIso(dateStr, startTimeStr);
		endIso = toIso(dateStr, endTimeStr);
	} else if (dateStr && durationString) {
		const dur = parseDuration(durationString);
		if (dur == null) {
			return c.json({ error: "Invalid durationString" }, 400);
		}
		durationSeconds = dur;
		// default: end now on given date (approx)
		// If date is today, use current time, else use end of day
		const today = new Date().toISOString().slice(0, 10);
		if (dateStr === today) {
			const end = new Date();
			endIso = end.toISOString();
			startIso = new Date(end.getTime() - dur * 1000).toISOString();
		} else {
			const end = new Date(`${dateStr}T23:59:59.000Z`);
			endIso = end.toISOString();
			startIso = new Date(end.getTime() - dur * 1000).toISOString();
		}
	} else {
		return c.json({ error: "Provide date with startTime/endTime or durationString" }, 400);
	}

	if (!startIso || !endIso || new Date(endIso).getTime() <= new Date(startIso).getTime()) {
		return c.json({ error: "Invalid start/end time" }, 400);
	}
	if (durationSeconds == null) {
		durationSeconds = Math.max(0, Math.floor((new Date(endIso).getTime() - new Date(startIso).getTime()) / 1000));
	}

	// Disallow if active timer exists
	const active = await c.env.DB.prepare(
		`SELECT id FROM time_entries WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
	)
		.bind(workspaceId, user?.id ?? null)
		.first();
	if (active) {
		return c.json({ error: "Stop active timer before creating manual entry" }, 400);
	}

	try {
		const ts = now.toISOString();
		await c.env.DB.prepare(
			`INSERT INTO time_entries
           (id, workspace_id, user_id, project_id, task_id, description, is_billable, start_time, end_time, duration, duration_seconds, status, source, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stopped', 'manual', ?, ?)`
		)
			.bind(
				id,
				workspaceId,
				user?.id ?? null,
				projectId,
				taskId,
				description,
				isBillable ? 1 : 0,
				startIso,
				endIso,
				durationSeconds,
				durationSeconds,
				ts,
				ts
			)
			.run();

		// Sync Tags
		if (tags.length > 0) {
			for (const tagId of tags) {
				await c.env.DB.prepare(
					"INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)"
				).bind(id, tagId).run();
			}
		}

		return c.json({
			id,
			workspaceId,
			userId: user?.id ?? null,
			projectId,
			description,
			isBillable,
			startTime: startIso,
			endTime: endIso,
			duration: durationSeconds,
			status: "stopped",
			source: "manual",
			createdAt: ts,
			updatedAt: ts,
			tags: await getEntryTags(c.env.DB, id)
		});
	} catch (err) {
		console.error("Manual Entry Error:", err);
		return c.json({ error: "Failed to create manual entry", details: (err as any).message }, 500);
	}
});

// Update a time entry
timeEntriesRouter.put("/:workspaceId/time-entries/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const now = new Date().toISOString();

	const fields: string[] = [];
	const values: any[] = [];

	// Simple scalar fields that can be updated directly
	const allowed = {
		description: "description",
		projectId: "project_id",
		status: "status",
		duration: "duration",
	} as const;
	for (const [k, v] of Object.entries(allowed)) {
		// eslint-disable-next-line no-prototype-builtins
		if (Object.prototype.hasOwnProperty.call(body, k) && body[k] !== undefined) {
			fields.push(`${v} = ?`);
			values.push(body[k]);
		}
	}

	// Tags are stored in junction table
	if (Object.prototype.hasOwnProperty.call(body, "tags") && body.tags !== undefined) {
		const rawTags = Array.isArray(body.tags) ? body.tags : [];
		const tagIds = rawTags.map((t: any) => (typeof t === "object" && t !== null ? t.id : t));
		await c.env.DB.prepare("DELETE FROM time_entry_tags WHERE time_entry_id = ?").bind(id).run();
		for (const tid of tagIds) {
			await c.env.DB.prepare("INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)")
				.bind(id, tid).run();
		}
	}

	// Billable flag is stored as an integer 0/1 in the database
	if (Object.prototype.hasOwnProperty.call(body, "isBillable") && body.isBillable !== undefined) {
		fields.push("is_billable = ?");
		values.push(body.isBillable ? 1 : 0);
	}

	// Handle start/end time updates with server-side duration recomputation
	const hasStart = body.startTime !== undefined;
	const hasEnd = body.endTime !== undefined;

	if (hasStart || hasEnd) {
		const current = await c.env.DB.prepare(
			`SELECT start_time as startTime, end_time as endTime
       FROM time_entries WHERE id = ? AND workspace_id = ?`
		)
			.bind(id, workspaceId)
			.first<{ startTime: string; endTime: string | null }>();

		if (!current) {
			return c.json({ error: "Not found" }, 404);
		}

		// Prefer new values from body, fall back to existing
		const startDate = hasStart ? new Date(body.startTime) : new Date(current.startTime);
		const endDate = hasEnd
			? body.endTime
				? new Date(body.endTime)
				: null
			: current.endTime
				? new Date(current.endTime)
				: null;

		if (!Number.isFinite(startDate.getTime())) {
			return c.json({ error: "Invalid startTime" }, 400);
		}
		if (endDate && !Number.isFinite(endDate.getTime())) {
			return c.json({ error: "Invalid endTime" }, 400);
		}

		// If we have both start and end, ensure ordering and recompute duration
		if (endDate) {
			if (endDate.getTime() <= startDate.getTime()) {
				return c.json({ error: "endTime must be after startTime" }, 400);
			}
		}

		// Apply start/end updates
		fields.push("start_time = ?");
		values.push(startDate.toISOString());

		if (endDate) {
			fields.push("end_time = ?");
			values.push(endDate.toISOString());

			const dur = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);
			fields.push("duration = ?", "duration_seconds = ?");
			values.push(dur, dur);
		}
	}

	fields.push("updated_at = ?");
	values.push(now);
	values.push(id, workspaceId);

	if (fields.length === 1 && !Object.prototype.hasOwnProperty.call(body, "tags")) {
		return c.json({ updated: false }, 400);
	}

	if (fields.length > 2) { // more than just updated_at
		await c.env.DB.prepare(
			`UPDATE time_entries SET ${fields.join(", ")} WHERE id = ? AND workspace_id = ?`
		)
			.bind(...values)
			.run();
	}
	// Return updated state including tags
	return c.json({ updated: true, id, workspaceId, updatedAt: now, tags: await getEntryTags(c.env.DB, id) });
});

// PATCH alias for partial updates (specifically requested for tags)
timeEntriesRouter.patch("/:workspaceId/time-entries/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	const body = await c.req.json().catch(() => ({}));
	const now = new Date().toISOString();

	const fields: string[] = [];
	const values: any[] = [];

	const allowed = {
		description: "description",
		projectId: "project_id",
		status: "status",
		isBillable: "is_billable"
	} as any;

	for (const k in body) {
		if (allowed[k]) {
			fields.push(`${allowed[k]} = ?`);
			values.push(k === "isBillable" ? (body[k] ? 1 : 0) : body[k]);
		}
	}

	if (body.tags !== undefined) {
		const rawTags = Array.isArray(body.tags) ? body.tags : [];
		const tagIds = rawTags.map((t: any) => (typeof t === "object" && t !== null ? t.id : t));
		await c.env.DB.prepare("DELETE FROM time_entry_tags WHERE time_entry_id = ?").bind(id).run();
		for (const tid of tagIds) {
			await c.env.DB.prepare("INSERT OR IGNORE INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)")
				.bind(id, tid).run();
		}
	}

	if (fields.length > 0) {
		fields.push("updated_at = ?");
		values.push(now);
		values.push(id, workspaceId);
		await c.env.DB.prepare(
			`UPDATE time_entries SET ${fields.join(", ")} WHERE id = ? AND workspace_id = ?`
		).bind(...values).run();
	}

	return c.json({ updated: true, id, workspaceId, updatedAt: now, tags: await getEntryTags(c.env.DB, id) });
});

// Delete a time entry
timeEntriesRouter.delete("/:workspaceId/time-entries/:id", async (c) => {
	const { workspaceId, id } = c.req.param();
	// Delete dependent pause segments first to satisfy FK constraints
	await c.env.DB.prepare(
		`DELETE FROM time_entry_pauses WHERE time_entry_id = ?`
	).bind(id).run();
	await c.env.DB.prepare(
		`DELETE FROM time_entries WHERE id = ? AND workspace_id = ?`
	)
		.bind(id, workspaceId)
		.run();
	return c.json({ deleted: true, id, workspaceId });
});
