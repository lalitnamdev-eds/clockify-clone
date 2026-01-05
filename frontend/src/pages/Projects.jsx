import { useEffect, useMemo, useState } from "react";
import { projectService } from "../services/projectService";
import { clientService } from "../services/clientService";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";
import { Button } from "../components/ui/button";

export default function ProjectsPage() {
	const [projects, setProjects] = useState([]);
	const [clients, setClients] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [query, setQuery] = useState("");
	const [sortBy, setSortBy] = useState("created"); // name | client | rate | created
	const [sortAsc, setSortAsc] = useState(false);
	const [page, setPage] = useState(1);
	const pageSize = 10;
	const [includeArchived, setIncludeArchived] = useState(false);

	// new project form
	const [name, setName] = useState("");
	const [clientId, setClientId] = useState("");
	const [hourlyRate, setHourlyRate] = useState("");

	const load = async () => {
		try {
			setLoading(true);
			const [pr, cl] = await Promise.all([
				projectService.list(DEFAULT_WORKSPACE_ID),
				clientService.list(DEFAULT_WORKSPACE_ID)
			]);
			setProjects(pr?.projects || []);
			setClients(cl?.clients || []);
		} catch (e) {
			setError(String(e));
		} finally {
			setLoading(false);
		}
	};
	useEffect(() => { load(); }, []);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return projects;
		return projects.filter((p) => p.name.toLowerCase().includes(q) || (p.clientName || "").toLowerCase().includes(q));
	}, [projects, query]);

	const sorted = useMemo(() => {
		const arr = [...filtered];
		arr.sort((a, b) => {
			if (sortBy === "name") return a.name.localeCompare(b.name);
			if (sortBy === "client") return (a.clientName || "").localeCompare(b.clientName || "");
			if (sortBy === "rate") return (a.hourlyRate ?? -1) - (b.hourlyRate ?? -1);
			return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
		});
		return sortAsc ? arr : arr.reverse();
	}, [filtered, sortBy, sortAsc]);

	const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
	const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

	const onCreate = async () => {
		if (!name.trim()) return;
		const payload = { name: name.trim(), hourlyRate: hourlyRate ? parseFloat(hourlyRate) : null };
		if (clientId) payload.clientId = clientId;
		const created = await projectService.create(DEFAULT_WORKSPACE_ID, payload);
		setProjects((prev) => [created, ...prev]);
		setName("");
		setClientId("");
		setHourlyRate("");
	};

	return (
		<div className="space-y-4">
			<h2 className="text-lg font-semibold">Projects</h2>

			<div className="flex items-center gap-2">
				<input className="h-10 w-64 border rounded px-2" placeholder="Search projects..." value={query} onChange={(e) => setQuery(e.target.value)} />
				<label className="flex items-center gap-2 text-sm">
					<input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
					<span>Show archived</span>
				</label>
				<div className="ml-auto flex items-center gap-2">
					<input className="h-10 w-64 border rounded px-2" placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
					<select className="h-10 border rounded px-2" value={clientId} onChange={(e) => setClientId(e.target.value)}>
						<option value="">No client</option>
						{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
					</select>
					<input className="h-10 w-28 border rounded px-2" placeholder="Rate/h" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} />
					<Button onClick={onCreate}>Create Project</Button>
				</div>
			</div>

			{loading ? (
				<div className="text-sm text-muted-foreground">Loading...</div>
			) : error ? (
				<div className="text-sm text-destructive">Failed to load: {error}</div>
			) : (
				<div className="bg-white border rounded-md">
					<table className="w-full text-sm">
						<thead>
							<tr className="border-b">
								<th className="text-left p-3"><button className="underline" onClick={() => { setSortBy("name"); setSortAsc((v) => !v); }}>Project</button></th>
								<th className="text-left p-3"><button className="underline" onClick={() => { setSortBy("client"); setSortAsc((v) => !v); }}>Client</button></th>
								<th className="text-left p-3"><button className="underline" onClick={() => { setSortBy("rate"); setSortAsc((v) => !v); }}>Rate</button></th>
								<th className="text-left p-3"><button className="underline" onClick={() => { setSortBy("created"); setSortAsc((v) => !v); }}>Created</button></th>
								<th className="text-right p-3">Actions</th>
							</tr>
						</thead>
						<tbody>
							{paged.map((p) => (
								<tr key={p.id} className="border-b last:border-none">
									<td className="p-3">
										<span className="inline-flex items-center gap-2">
											<input type="color" className="h-5 w-5" value={p.color || "#3B82F6"} onChange={(e) => {
												const color = e.target.value;
												projectService.update(DEFAULT_WORKSPACE_ID, p.id, { color }).then(() => {
													setProjects((prev) => prev.map((x) => x.id === p.id ? { ...x, color } : x));
												});
											}} />
											<InlineEditableText value={p.name} onSave={(v) => {
												projectService.update(DEFAULT_WORKSPACE_ID, p.id, { name: v }).then(() => {
													setProjects((prev) => prev.map((x) => x.id === p.id ? { ...x, name: v } : x));
												});
											}} />
										</span>
									</td>
									<td className="p-3">
										<select className="h-8 border rounded px-2" value={p.clientId || ""} onChange={(e) => {
											const clientId = e.target.value || null;
											projectService.update(DEFAULT_WORKSPACE_ID, p.id, { clientId }).then(() => {
												const clientName = clients.find((c) => c.id === clientId)?.name || null;
												setProjects((prev) => prev.map((x) => x.id === p.id ? { ...x, clientId, clientName } : x));
											});
										}}>
											<option value="">No client</option>
											{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
										</select>
									</td>
									<td className="p-3">
										<input className="h-8 w-28 border rounded px-2" value={p.hourlyRate ?? ""} placeholder="Rate/h" onChange={(e) => {
											const v = e.target.value;
											setProjects((prev) => prev.map((x) => x.id === p.id ? { ...x, hourlyRate: v } : x));
										}} onBlur={(e) => {
											const v = e.target.value;
											const rate = v === "" ? null : parseFloat(v);
											projectService.update(DEFAULT_WORKSPACE_ID, p.id, { hourlyRate: rate }).catch(() => {});
										}} />
									</td>
									<td className="p-3">{p.createdAt ? new Date(p.createdAt).toLocaleString() : ""}</td>
									<td className="p-3 text-right">
										<Button size="sm" variant="outline" onClick={async () => {
											await projectService.update(DEFAULT_WORKSPACE_ID, p.id, { archived: p.archived ? 0 : 1 });
											setProjects((prev) => prev.map((x) => x.id === p.id ? { ...x, archived: p.archived ? 0 : 1 } : x));
										}}>{p.archived ? "Unarchive" : "Archive"}</Button>
										<Button size="sm" variant="destructive" onClick={async () => {
											if (!confirm("Delete this project?")) return;
											await projectService.delete(DEFAULT_WORKSPACE_ID, p.id);
											setProjects((prev) => prev.filter((x) => x.id !== p.id));
										}}>Delete</Button>
									</td>
								</tr>
							))}
							{sorted.length === 0 && (
								<tr>
									<td className="p-3 text-muted-foreground" colSpan={4}>No projects</td>
								</tr>
							)}
						</tbody>
					</table>
					<div className="flex items-center justify-between p-3">
						<div className="text-xs text-muted-foreground">Page {page} / {totalPages}</div>
						<div className="flex items-center gap-2">
							<Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
							<Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}

function InlineEditableText({ value, onSave }) {
	const [editing, setEditing] = useState(false);
	const [text, setText] = useState(value);
	useEffect(() => setText(value), [value]);
	if (!editing) {
		return <span className="cursor-text" onClick={() => setEditing(true)}>{value}</span>;
	}
	return (
		<span className="inline-flex items-center gap-2">
			<input className="h-8 border rounded px-2" value={text} onChange={(e) => setText(e.target.value)} />
			<Button size="sm" onClick={() => { onSave(text); setEditing(false); }}>Save</Button>
			<Button size="sm" variant="ghost" onClick={() => { setText(value); setEditing(false); }}>Cancel</Button>
		</span>
	);
}


