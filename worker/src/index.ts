import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./types/env";
import { timerRouter } from "./handlers/timer";
import { projectsRouter } from "./handlers/projects";
import { timeEntriesRouter } from "./handlers/timeEntries";
import { clientsRouter } from "./handlers/clients";
import { tasksRouter } from "./handlers/tasks";
import { tagsRouter } from "./handlers/tags";
import { settingsRouter } from "./handlers/settings";
import { userSettingsRouter } from "./handlers/userSettings";

export { Timer } from "./durable-objects/Timer";

const app = new Hono<{ Bindings: Env }>();

app.use("*", cors({ origin: "*", allowHeaders: ["*"], allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"] }));

// API routes (auth deferred)
app.route("/api/workspaces", timerRouter);
app.route("/api/workspaces", projectsRouter);
app.route("/api/workspaces", timeEntriesRouter);
app.route("/api/workspaces", clientsRouter);
app.route("/api/workspaces", tasksRouter);
app.route("/api/workspaces", tagsRouter);
app.route("/api/workspaces", settingsRouter);
app.route("/api", userSettingsRouter);

// WebSocket endpoint -> Durable Object (workspace-scoped)
app.get("/ws", async (c) => {
	const url = new URL(c.req.url);
	const workspaceId = url.searchParams.get("workspaceId");
	if (!workspaceId) {
		return c.json({ error: "workspaceId is required" }, 400);
	}
	const id = c.env.TIMER.idFromName(workspaceId);
	const stub = c.env.TIMER.get(id);
	return await stub.fetch(c.req.raw);
});

export default app;


