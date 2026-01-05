import type { Env } from "../types/env";

type Client = WebSocket;

export class Timer {
	private state: DurableObjectState;
	private env: Env;
	private clients: Set<Client>;

	constructor(state: DurableObjectState, env: Env) {
		this.state = state;
		this.env = env;
		this.clients = new Set<Client>();
	}

	async fetch(request: Request) {
		if (request.headers.get("Upgrade") !== "websocket") {
			return new Response("Expected WebSocket", { status: 426 });
		}

		const pair = new WebSocketPair();
		const [client, server] = [pair[0], pair[1]];

		server.accept();

		this.clients.add(server);

		server.addEventListener("message", (event: MessageEvent) => {
			// Broadcast received messages to all connected clients
			for (const ws of this.clients) {
				try {
					ws.send(event.data);
				} catch {
					// ignore send errors
				}
			}
		});

		const cleanup = () => {
			this.clients.delete(server);
			try {
				server.close();
			} catch {
				// ignore
			}
		};

		server.addEventListener("close", cleanup);
		server.addEventListener("error", cleanup);

		return new Response(null, { status: 101, webSocket: client });
	}
}


