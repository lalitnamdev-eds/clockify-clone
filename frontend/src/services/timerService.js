import { api } from "./api";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";

const base = (workspaceId = DEFAULT_WORKSPACE_ID) => `/workspaces/${workspaceId}`;

export const timerService = {
	getCurrent: (workspaceId) => api.get(`${base(workspaceId)}/timer/current`),
	start: (workspaceId, payload) => api.post(`${base(workspaceId)}/timer/start`, payload),
	stop: (workspaceId) => api.post(`${base(workspaceId)}/timer/stop`),
	pause: (workspaceId) => api.post(`${base(workspaceId)}/timer/pause`),
	resume: (workspaceId) => api.post(`${base(workspaceId)}/timer/resume`),
	update: (workspaceId, payload) => api.post(`${base(workspaceId)}/timer/update`, payload),
};


