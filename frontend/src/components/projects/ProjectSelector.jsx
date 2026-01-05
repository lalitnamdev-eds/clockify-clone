import { useEffect, useMemo, useRef, useState } from "react";
import { projectService } from "../../services/projectService";
import { clientService } from "../../services/clientService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { Button } from "../ui/button";

export default function ProjectSelector({ value, onChange }) {
	const [projects, setProjects] = useState([]);
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [showCreate, setShowCreate] = useState(false);
	const [newProjectName, setNewProjectName] = useState("");
	const [clients, setClients] = useState([]);
	const [clientQuery, setClientQuery] = useState("");
	const [selectedClientId, setSelectedClientId] = useState(null);
	const containerRef = useRef(null);

	useEffect(() => {
		projectService.list(DEFAULT_WORKSPACE_ID).then((res) => {
			setProjects(res?.projects || []);
		}).catch(() => {});
		clientService.list(DEFAULT_WORKSPACE_ID).then((res) => {
			setClients(res?.clients || []);
		}).catch(() => {});
		function onDoc(e) {
			if (!containerRef.current) return;
			if (!containerRef.current.contains(e.target)) setOpen(false);
		}
		document.addEventListener("mousedown", onDoc);
		return () => document.removeEventListener("mousedown", onDoc);
	}, []);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return projects;
		return projects.filter((p) => p.name.toLowerCase().includes(q));
	}, [projects, query]);

	const selected = projects.find((p) => p.id === value) || null;

	const filteredClients = useMemo(() => {
		const q = clientQuery.trim().toLowerCase();
		if (!q) return clients;
		return clients.filter((c) => c.name.toLowerCase().includes(q));
	}, [clients, clientQuery]);

	const onCreateNew = async () => {
		if (!newProjectName || newProjectName.trim().length === 0) return;
		let clientId = selectedClientId;
		let clientName = null;
		if (!clientId && clientQuery.trim()) {
			const createdClient = await clientService.create(DEFAULT_WORKSPACE_ID, { name: clientQuery.trim() });
			clientId = createdClient.id;
			clientName = createdClient.name;
			setClients((prev) => [...prev, createdClient]);
		}
		const created = await projectService.create(DEFAULT_WORKSPACE_ID, { name: newProjectName.trim(), clientId, clientName });
		setProjects((prev) => [{ id: created.id, name: created.name, color: created.color, clientId: created.clientId, clientName: created.clientName }, ...prev ]);
		onChange?.(created.id);
		setShowCreate(false);
		setOpen(false);
		setNewProjectName("");
		setSelectedClientId(null);
		setClientQuery("");
	};

	return (
		<div className="relative" ref={containerRef}>
			<Button variant="outline" type="button" onClick={() => setOpen((v) => !v)}>
				{selected ? (
					<span className="inline-flex items-center gap-2">
						<span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: selected.color || "#3B82F6" }} />
						{selected.name}
					</span>
				) : "Project"}
			</Button>
			{open && (
				<div className="absolute z-20 mt-2 w-80 rounded-md border bg-white shadow">
					{!showCreate ? (
						<>
							<div className="p-2">
								<input
									className="w-full h-9 px-2 border rounded"
									placeholder="Search Project or Client"
									value={query}
									onChange={(e) => setQuery(e.target.value)}
								/>
							</div>
							<div className="max-h-72 overflow-auto">
								{filtered.map((p) => (
									<button
										key={p.id}
										className="w-full text-left px-3 py-2 hover:bg-accent flex items-center justify-between"
										onClick={() => {
											onChange?.(p.id);
											setOpen(false);
										}}
									>
										<span>{p.name}</span>
										{p.clientName && <span className="text-xs text-muted-foreground">{p.clientName}</span>}
									</button>
								))}
								{filtered.length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">No projects yet</div>}
							</div>
							<div className="p-2 border-t">
								<Button variant="secondary" className="w-full" onClick={() => setShowCreate(true)}>Create new Project</Button>
							</div>
						</>
					) : (
						<div className="p-3 space-y-3">
							<input className="w-full h-9 px-2 border rounded" placeholder="Enter Project name" value={newProjectName} onChange={(e) => setNewProjectName(e.target.value)} />
							<div>
								<div className="text-xs text-muted-foreground mb-1">Client</div>
								<input className="w-full h-9 px-2 border rounded" placeholder="Select or type client" value={clientQuery} onChange={(e) => { setClientQuery(e.target.value); setSelectedClientId(null); }} />
								{clientQuery && (
									<div className="max-h-40 overflow-auto border rounded mt-1">
										{filteredClients.map((c) => (
											<button key={c.id} className="w-full text-left px-3 py-2 hover:bg-accent" onClick={() => { setSelectedClientId(c.id); setClientQuery(c.name); }}>
												{c.name}
											</button>
										))}
									</div>
								)}
							</div>
							<div className="flex justify-end gap-2">
								<Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
								<Button onClick={onCreateNew}>Create</Button>
							</div>
						</div>
					)}
				</div>
			)}
		</div>
	);
}


