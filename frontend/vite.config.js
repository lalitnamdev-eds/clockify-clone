import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
	plugins: [react()],
	server: {
		port: 5173,
		// Allow external hosts (e.g., ngrok) to access the dev server
		allowedHosts: true,
		host: true,
		proxy: {
			"/api": {
				target: "http://localhost:8787",
				changeOrigin: true
			},
			"/ws": {
				target: "http://localhost:8787",
				changeOrigin: true,
				ws: true
			}
		}
	}
});


