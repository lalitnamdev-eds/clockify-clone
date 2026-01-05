import { api } from "./api";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";

const base = (workspaceId = DEFAULT_WORKSPACE_ID) => `/workspaces/${workspaceId}`;

export const projectService = {
	list: (workspaceId) => api.get(`${base(workspaceId)}/projects`),
	create: (workspaceId, payload) => api.post(`${base(workspaceId)}/projects`, payload),
	update: (workspaceId, id, payload) => api.put(`${base(workspaceId)}/projects/${id}`, payload),
	delete: (workspaceId, id) => api.delete(`${base(workspaceId)}/projects/${id}`),
};


