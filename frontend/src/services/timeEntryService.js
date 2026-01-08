import { api } from "./api";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";

const base = (workspaceId = DEFAULT_WORKSPACE_ID) => `/workspaces/${workspaceId}`;

export const timeEntryService = {
	list: (workspaceId) => api.get(`${base(workspaceId)}/time-entries`),
	create: (workspaceId, payload) => api.post(`${base(workspaceId)}/time-entries`, payload),
	update: (workspaceId, id, payload) => api.put(`${base(workspaceId)}/time-entries/${id}`, payload),
	delete: (workspaceId, id) => api.delete(`${base(workspaceId)}/time-entries/${id}`),
	createManual: (workspaceId, payload) => api.post(`${base(workspaceId)}/time-entries/manual`, payload),
	listTrackerByDate: (workspaceId, date) => api.get(`${base(workspaceId)}/time-entries?mode=tracker&date=${encodeURIComponent(date)}`),
	copy: (workspaceId, id) => api.post(`${base(workspaceId)}/time-entries/${id}/copy`, {}),
	split: (workspaceId, id, payload) => api.post(`${base(workspaceId)}/time-entries/${id}/split`, payload),
	recent: (workspaceId, limit=20) => api.get(`${base(workspaceId)}/time-entries/recent?limit=${limit}`),
	continueExisting: (workspaceId, id) => api.post(`${base(workspaceId)}/time-entries/${id}/continue`, {}),
	listCalendar: (workspaceId, start, end) => api.get(`${base(workspaceId)}/calendar?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`)
};


