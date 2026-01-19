import { useEffect, useRef, useState, useMemo } from "react";
import { Search, Plus, X } from "lucide-react";
import { projectService } from "../../services/projectService";
import { clientService } from "../../services/clientService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { cn } from "../../lib/utils";

export default function ProjectSelector({ value, onChange, onOpenChange, readOnly = false }) {
	const [open, setOpen] = useState(false);

	useEffect(() => {
		onOpenChange?.(open);
	}, [open, onOpenChange]);

	const [search, setSearch] = useState("");
	const [projects, setProjects] = useState([]);
	const [clients, setClients] = useState([]);
	const [highlighted, setHighlighted] = useState(0);
	const [creating, setCreating] = useState(false);
	const [newName, setNewName] = useState("");
	const [clientQuery, setClientQuery] = useState("");

	const ref = useRef(null);
	const inputRef = useRef(null);

	/* ---------------- data ---------------- */

	useEffect(() => {
		// If read-only and no value, we might avoid fetching? 
		// But we need to fetch to show the selected project name/color even if readOnly.
		projectService.list(DEFAULT_WORKSPACE_ID).then(r => {
			setProjects(r?.projects || []);
		});
		clientService.list(DEFAULT_WORKSPACE_ID).then(r => {
			setClients(r?.clients || []);
		});
	}, []);

	const selected = projects.find(p => p.id === value) || null;

	const filtered = useMemo(() => {
		const q = search.toLowerCase();
		return projects.filter(p =>
			p.name.toLowerCase().includes(q) ||
			p.clientName?.toLowerCase().includes(q)
		);
	}, [projects, search]);

	/* ---------------- behavior ---------------- */
	useEffect(() => {
		if (open && inputRef.current) inputRef.current.focus();
	}, [open]);

	useEffect(() => {
		const close = e => ref.current && !ref.current.contains(e.target) && setOpen(false);
		document.addEventListener("mousedown", close);
		return () => document.removeEventListener("mousedown", close);
	}, []);

	const onKeyDown = e => {
		if (readOnly) return;
		if (!open) {
			if (e.key === "Enter" || e.key === " ") {
				setOpen(true);
				e.preventDefault();
			}
			return;
		}

		// Items: "No project" (index 0), then filtered projects
		const maxIndex = filtered.length;

		if (e.key === "ArrowDown") {
			e.preventDefault();
			setHighlighted(h => Math.min(h + 1, maxIndex));
		}
		if (e.key === "ArrowUp") {
			e.preventDefault();
			setHighlighted(h => Math.max(h - 1, 0));
		}
		if (e.key === "Enter") {
			e.preventDefault();
			if (highlighted === 0) {
				select({ id: null });
			} else if (highlighted <= filtered.length) {
				select(filtered[highlighted - 1]);
			}
		}
		if (e.key === "Escape") setOpen(false);
	};

	const select = p => {
		onChange(p.id);
		setOpen(false);
		setSearch("");
		setHighlighted(0);
	};

	const createProject = async () => {
		if (!newName.trim()) return;

		let clientId = null;
		if (clientQuery.trim()) {
			const c = await clientService.create(DEFAULT_WORKSPACE_ID, { name: clientQuery });
			clientId = c.id;
			setClients(prev => [...prev, c]);
		}

		const p = await projectService.create(DEFAULT_WORKSPACE_ID, {
			name: newName.trim(),
			clientId
		});

		setProjects(prev => [p, ...prev]);
		onChange(p.id);
		setCreating(false);
		setOpen(false);
		setNewName("");
		setClientQuery("");
	};

	/* ---------------- UI ---------------- */

	return (
		<div ref={ref} className="relative w-full" onKeyDown={onKeyDown}>
			<div
				role="button"
				tabIndex={readOnly ? -1 : 0}
				onClick={() => !readOnly && setOpen(o => !o)}
				className={cn(
					"w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm",
					readOnly ? "cursor-default opacity-90" : "cursor-pointer border border-transparent hover:border-gray-300 transition-colors group",
					selected ? "text-gray-800" : "text-gray-400"
				)}
			>
				{selected ? (
					<>
						<span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: selected.color || "#03a9f4" }} />
						<span className="truncate font-medium flex-1" style={{ color: selected.color || "#03a9f4" }}>
							{selected.name}
						</span>
						<X
							className="h-3.5 w-3.5 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
							onClick={e => {
								e.stopPropagation();
								onChange(null);
							}}
						/>
					</>
				) : (
					<>
						<Plus className="h-4 w-4 text-sky-500" />
						<span className="text-sky-500 font-medium whitespace-nowrap">Project</span>
					</>
				)}
			</div>

			{open && (
				<div className="absolute left-0 mt-1 w-72 bg-white border border-gray-200 rounded shadow-xl z-[100] overflow-hidden flex flex-col">
					{!creating ? (
						<>
							<div className="p-2 border-b border-gray-100">
								<div className="relative">
									<Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
									<input
										ref={inputRef}
										value={search}
										onChange={e => setSearch(e.target.value)}
										placeholder="Find project…"
										className="w-full pl-9 pr-3 py-2 text-sm border-none focus:ring-0 outline-none"
									/>
								</div>
							</div>

							<div className="overflow-y-auto max-h-60">
								{/* "No project" option */}
								<button
									onClick={() => select({ id: null })}
									className={cn(
										"w-full px-3 py-2.5 flex items-center gap-2 text-sm text-left border-b border-gray-50",
										highlighted === 0 && "bg-gray-50"
									)}
								>
									<span className="w-2.5 h-2.5 rounded-full border border-gray-300" />
									<span className="text-gray-500 italic">No project</span>
								</button>

								{filtered.map((p, i) => (
									<button
										key={p.id}
										onClick={() => select(p)}
										className={cn(
											"w-full px-3 py-2.5 flex items-center gap-2 text-sm text-left transition-colors",
											highlighted === i + 1 && "bg-gray-50"
										)}
									>
										<span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: p.color || "#03a9f4" }} />
										<div className="truncate flex-1">
											<div className="font-medium text-gray-700">{p.name}</div>
											{p.clientName && (
												<div className="text-[11px] text-gray-400 uppercase tracking-wider">{p.clientName}</div>
											)}
										</div>
									</button>
								))}

								{filtered.length === 0 && search && (
									<div className="px-3 py-4 text-sm text-gray-400 text-center">
										No project found
									</div>
								)}
							</div>

							<button
								className="px-3 py-3 text-sm text-sky-600 hover:bg-sky-50 flex items-center gap-2 border-t"
								onClick={() => setCreating(true)}
							>
								<Plus className="h-4 w-4" /> Add new project
							</button>
						</>
					) : (
						<div className="p-4 space-y-3 bg-gray-50">
							<div className="text-xs font-semibold text-gray-400 uppercase">Create new project</div>
							<input
								className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none"
								placeholder="Project name"
								value={newName}
								onChange={e => setNewName(e.target.value)}
								autoFocus
							/>
							<input
								className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none"
								placeholder="Client (optional)"
								value={clientQuery}
								onChange={e => setClientQuery(e.target.value)}
							/>
							<div className="flex justify-end gap-3 pt-2">
								<button className="text-sm text-gray-500 hover:text-gray-700" onClick={() => setCreating(false)}>
									Cancel
								</button>
								<button className="text-sm font-semibold text-sky-600 hover:text-sky-800" onClick={createProject}>
									Create
								</button>
							</div>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
