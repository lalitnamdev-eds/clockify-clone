import { api } from "./api";

export const userSettingsService = {
	get: () => api.get(`/settings/user`),
	update: (payload) => api.post(`/settings/user`, payload),
};


