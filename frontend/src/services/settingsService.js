import { api } from "./api";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";

const base = (workspaceId = DEFAULT_WORKSPACE_ID) => `/workspaces/${workspaceId}`;

export const settingsService = {
	get: (workspaceId) => api.get(`${base(workspaceId)}/settings`),
	update: (workspaceId, payload) => api.post(`${base(workspaceId)}/settings`, payload),
};


