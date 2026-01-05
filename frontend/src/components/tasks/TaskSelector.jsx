import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "../ui/button";
import { taskService } from "../../services/taskService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";

export default function TaskSelector({ projectId, value, onChange }) {
	const [open, setOpen] = useState(false);
	const [tasks, setTasks] = useState([]);
	const [query, setQuery] = useState("");
	const [creatingName, setCreatingName] = useState("");
	const containerRef = useRef(null);

	useEffect(() => {
		if (!projectId) return setTasks([]);
		taskService.listByProject(DEFAULT_WORKSPACE_ID, projectId).then((res) => {
			setTasks(res?.tasks || []);
		}).catch(() => {});
	}, [projectId]);

	useEffect(() => {
		function onDocClick(e) {
			if (!containerRef.current) return;
			if (!containerRef.current.contains(e.target)) setOpen(false);
		}
		document.addEventListener("mousedown", onDocClick);
		return () => document.removeEventListener("mousedown", onDocClick);
	}, []);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return tasks;
		return tasks.filter((t) => t.name.toLowerCase().includes(q));
	}, [tasks, query]);

	const selected = tasks.find((t) => t.id === value) || null;

	const createTask = async () => {
		if (!creatingName || !projectId) return;
		const created = await taskService.create(DEFAULT_WORKSPACE_ID, projectId, { name: creatingName.trim() });
		setTasks((prev) => [{ id: created.id, name: created.name }, ...prev]);
		onChange?.(created.id);
		setCreatingName("");
		setOpen(false);
	};

	if (!projectId) return null;

	return (
		<div className="relative" ref={containerRef}>
			<Button variant="outline" type="button" onClick={() => setOpen((v) => !v)}>
				{selected ? selected.name : "Task"}
			</Button>
			{open && (
				<div className="absolute z-20 mt-2 w-72 rounded-md border bg-white shadow">
					<div className="p-2">
						<input className="h-9 w-full border rounded px-2" placeholder="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} />
					</div>
					<div className="max-h-72 overflow-auto">
						{filtered.map((t) => (
							<button key={t.id} className="w-full text-left px-3 py-2 hover:bg-accent" onClick={() => { onChange?.(t.id); setOpen(false); }}>
								{t.name}
							</button>
						))}
						{filtered.length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">No tasks yet</div>}
					</div>
					<div className="p-2 border-t space-y-2">
						<input className="h-9 w-full border rounded px-2" placeholder="New task name" value={creatingName} onChange={(e) => setCreatingName(e.target.value)} />
						<Button className="w-full" onClick={createTask}>Create task</Button>
					</div>
				</div>
			)}
		</div>
	);
}


