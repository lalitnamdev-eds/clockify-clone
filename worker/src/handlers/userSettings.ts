import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const userSettingsRouter = new Hono<{ Bindings: Env }>();
userSettingsRouter.use("*", withAuth);

userSettingsRouter.get("/settings/user", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	if (!user?.id) return c.json({ timeFormat: "hms", rounding: null });
	const row = await c.env.DB.prepare("SELECT time_format as timeFormat, rounding FROM user_settings WHERE user_id = ?").bind(user.id).first();
	return c.json(row || { timeFormat: "hms", rounding: null });
});

userSettingsRouter.post("/settings/user", async (c) => {
	const user = c.get("user") as { id: string } | undefined;
	if (!user?.id) return c.json({ error: "unauthorized" }, 401);
	const body = await c.req.json().catch(() => ({}));
	const tf = body?.timeFormat || "hms";
	const rounding = body?.rounding ?? null;
	const now = new Date().toISOString();
	await c.env.DB.prepare(
		`INSERT INTO user_settings (user_id, time_format, rounding, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         time_format = excluded.time_format,
         rounding = excluded.rounding,
         updated_at = excluded.updated_at`
	)
		.bind(user.id, tf, rounding, now, now)
		.run();
	return c.json({ ok: true, timeFormat: tf, rounding, updatedAt: now });
});


