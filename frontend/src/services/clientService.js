import { api } from "./api";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";

const base = (workspaceId = DEFAULT_WORKSPACE_ID) => `/workspaces/${workspaceId}`;

export const clientService = {
	list: (workspaceId) => api.get(`${base(workspaceId)}/clients`),
	create: (workspaceId, payload) => api.post(`${base(workspaceId)}/clients`, payload),
	update: (workspaceId, id, payload) => api.put(`${base(workspaceId)}/clients/${id}`, payload),
	delete: (workspaceId, id) => api.delete(`${base(workspaceId)}/clients/${id}`),
};


