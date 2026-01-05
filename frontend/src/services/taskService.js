import { api } from "./api";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";

const base = (workspaceId = DEFAULT_WORKSPACE_ID) => `/workspaces/${workspaceId}`;

export const taskService = {
	listByProject: (workspaceId, projectId) => api.get(`${base(workspaceId)}/projects/${projectId}/tasks`),
	create: (workspaceId, projectId, payload) => api.post(`${base(workspaceId)}/projects/${projectId}/tasks`, payload),
};


