import { useEffect, useMemo, useState } from "react";
import { clientService } from "../services/clientService";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";
import { Button } from "../components/ui/button";

export default function ClientsPage() {
	const [clients, setClients] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [query, setQuery] = useState("");
	const [newName, setNewName] = useState("");
	const [sortAsc, setSortAsc] = useState(true);
	const [page, setPage] = useState(1);
	const pageSize = 10;
	const [includeArchived, setIncludeArchived] = useState(false);

	const load = async () => {
		try {
			setLoading(true);
			const res = await clientService.list(DEFAULT_WORKSPACE_ID);
			setClients(res?.clients || []);
		} catch (e) {
			setError(String(e));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => { load(); }, []);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return clients;
		return clients.filter((c) => c.name.toLowerCase().includes(q));
	}, [clients, query]);

	const sorted = useMemo(() => {
		const arr = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
		return sortAsc ? arr : arr.reverse();
	}, [filtered, sortAsc]);

	const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
	const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

	const onCreate = async () => {
		if (!newName.trim()) return;
		const created = await clientService.create(DEFAULT_WORKSPACE_ID, { name: newName.trim() });
		setClients((prev) => [created, ...prev]);
		setNewName("");
	};

	const onArchiveToggle = async (id, archived) => {
		await clientService.update(DEFAULT_WORKSPACE_ID, id, { archived: archived ? 1 : 0 });
		setClients((prev) => prev.map((c) => (c.id === id ? { ...c, archived } : c)));
	};

	const onSave = async (id, name) => {
		await clientService.update(DEFAULT_WORKSPACE_ID, id, { name });
		setClients((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
	};

	const onDelete = async (id) => {
		if (!confirm("Delete this client?")) return;
		await clientService.delete(DEFAULT_WORKSPACE_ID, id);
		setClients((prev) => prev.filter((c) => c.id !== id));
	};

	return (
		<div className="space-y-4">
			<h2 className="text-lg font-semibold">Clients</h2>

			<div className="flex items-center gap-2">
				<input className="h-10 w-64 border rounded px-2" placeholder="Search clients..." value={query} onChange={(e) => setQuery(e.target.value)} />
				<label className="flex items-center gap-2 text-sm">
					<input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
					<span>Show archived</span>
				</label>
				<div className="ml-auto flex items-center gap-2">
					<input className="h-10 w-64 border rounded px-2" placeholder="New client name" value={newName} onChange={(e) => setNewName(e.target.value)} />
					<Button onClick={onCreate}>Add Client</Button>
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
								<th className="text-left p-3">
									<button className="underline" onClick={() => setSortAsc((v) => !v)}>Name</button>
								</th>
								<th className="text-left p-3">Created</th>
								<th className="text-right p-3">Actions</th>
							</tr>
						</thead>
						<tbody>
							{paged.map((c) => (
								<tr key={c.id} className="border-b last:border-none">
									<td className="p-3">
										<InlineEditableText value={c.name} onSave={(v) => onSave(c.id, v)} />
									</td>
									<td className="p-3">{c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}</td>
									<td className="p-3 text-right">
										<Button size="sm" variant="outline" onClick={() => onArchiveToggle(c.id, !c.archived)}>{c.archived ? "Unarchive" : "Archive"}</Button>
										<Button size="sm" variant="destructive" onClick={() => onDelete(c.id)}>Delete</Button>
									</td>
								</tr>
							))}
							{sorted.length === 0 && (
								<tr>
									<td className="p-3 text-muted-foreground" colSpan={2}>No clients</td>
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


