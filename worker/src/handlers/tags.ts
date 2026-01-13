import { Hono } from "hono";
import type { Env } from "../types/env";
import { withAuth } from "../middleware/auth";

export const tagsRouter = new Hono<{ Bindings: Env }>();

tagsRouter.use("*", withAuth);

// List all tags for a workspace
tagsRouter.get("/:workspaceId/tags", async (c) => {
    const { workspaceId } = c.req.param();
    const { results } = await c.env.DB.prepare(
        `SELECT id, name, created_at as createdAt 
		 FROM tags 
		 WHERE workspace_id = ? 
		 ORDER BY LOWER(name) ASC`
    ).bind(workspaceId).all();

    return c.json({ tags: results ?? [] });
});

// Create a tag (upsert behavior)
tagsRouter.post("/:workspaceId/tags", async (c) => {
    const { workspaceId } = c.req.param();
    const body = await c.req.json();
    const name = (body.name || "").trim();

    if (!name) {
        return c.json({ error: "Tag name is required" }, 400);
    }

    const now = new Date().toISOString();

    // Check if exists (case-insensitive)
    const existing = await c.env.DB.prepare(
        "SELECT id, name, created_at as createdAt FROM tags WHERE workspace_id = ? AND LOWER(name) = LOWER(?)"
    ).bind(workspaceId, name).first();

    if (existing) {
        return c.json(existing);
    }

    // Create new
    const id = crypto.randomUUID();
    await c.env.DB.prepare(
        "INSERT INTO tags (id, workspace_id, name, created_at) VALUES (?, ?, ?, ?)"
    ).bind(id, workspaceId, name, now).run();

    return c.json({ id, name, createdAt: now }, 201);
});

// Delete a tag
tagsRouter.delete("/:workspaceId/tags/:tagId", async (c) => {
    const { workspaceId, tagId } = c.req.param();
    await c.env.DB.prepare(
        "DELETE FROM tags WHERE id = ? AND workspace_id = ?"
    ).bind(tagId, workspaceId).run();

    return c.json({ success: true });
});
