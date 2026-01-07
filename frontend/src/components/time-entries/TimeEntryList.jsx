import { useEffect, useState, useRef } from "react";
import { timeEntryService } from "../../services/timeEntryService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { formatDuration, formatDurationWithPref } from "../../utils/dateUtils";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Tag, DollarSign, FolderKanban, Play, Pause, MoreVertical, Calendar } from "lucide-react";
import { timerService } from "../../services/timerService";
import ProjectSelector from "../projects/ProjectSelector";
import TagSelector from "../tags/TagSelector";

function getTodayISODate() {
	const d = new Date();
	return d.toISOString().slice(0, 10);
}

function yyyyMmDd(iso) {
	return iso ? iso.slice(0, 10) : "";
}

function dayLabel(isoDay) {
	const today = new Date();
	const ymdToday = today.toISOString().slice(0, 10);
	const yesterday = new Date(today);
	yesterday.setDate(today.getDate() - 1);
	const ymdYesterday = yesterday.toISOString().slice(0, 10);
	if (isoDay === ymdToday) return "Today";
	if (isoDay === ymdYesterday) return "Yesterday";
	const d = new Date(isoDay + "T00:00:00Z");
	return d.toLocaleDateString(undefined, { weekday: "long" });
}

export default function TimeEntryList() {
	const [items, setItems] = useState([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(null);
	const [lastDeleted, setLastDeleted] = useState(null);
	const [showUndo, setShowUndo] = useState(false);
	const [selectedIds, setSelectedIds] = useState(new Set());
	const [openMenuId, setOpenMenuId] = useState(null); // Track which entry's menu is open
	// Filters
	const [start, setStart] = useState(getTodayISODate());
	const [end, setEnd] = useState(getTodayISODate());
	const [projectId, setProjectId] = useState("");
	const [clientId, setClientId] = useState("");
	const [tagFilter, setTagFilter] = useState("");

	const totalSeconds = items.reduce((sum, e) => sum + (e.duration || 0), 0);
	const [timeFormat, setTimeFormat] = useState("hms");
	useEffect(() => {
		fetch("/api/settings/user")
			.then((r) => (r.ok ? r.json() : { timeFormat: "hms" }))
			.then((v) => { if (v?.timeFormat) setTimeFormat(v.timeFormat); })
			.catch(() => { });
	}, []);

	// Helper: dynamic duration for active entries
	function entryDurationSeconds(e) {
		if (e.status === "active" && e.startTime) {
			return Math.max(0, Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000));
		}
		return e.duration ?? 0;
	}
	// Tick to refresh dynamic totals while any entry is active
	const [tick, setTick] = useState(0);
	useEffect(() => {
		if (!items.some((e) => e.status === "active")) return;
		const t = setInterval(() => setTick((v) => v + 1), 1000);
		return () => clearInterval(t);
	}, [items]);

	const load = async () => {
		try {
			setLoading(true);
			const params = new URLSearchParams();
			if (start) params.set("start", start);
			if (end) params.set("end", end);
			if (projectId) params.set("projectId", projectId);
			if (clientId) params.set("clientId", clientId);
			if (tagFilter) params.set("tag", tagFilter);
			const res = await fetch(`/api/workspaces/${DEFAULT_WORKSPACE_ID}/time-entries?${params.toString()}`).then(r => r.json());
			setItems(res?.timeEntries || []);
		} catch (e) {
			setError(String(e));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, []);

	// Refresh on global timer updates (start/stop/pause/resume/continue)
	useEffect(() => {
		function onUpdate() { load(); }
		window.addEventListener("timer-updated", onUpdate);
		return () => window.removeEventListener("timer-updated", onUpdate);
	}, []);

	const onDelete = async (id) => {
		const entry = items.find((x) => x.id === id);
		await timeEntryService.delete(DEFAULT_WORKSPACE_ID, id);
		setItems((prev) => prev.filter((i) => i.id !== id));
		setLastDeleted(entry);
		setShowUndo(true);
		setTimeout(() => setShowUndo(false), 5000);
	};

	const onResume = async (entry) => {
		await timeEntryService.continueExisting(DEFAULT_WORKSPACE_ID, entry.id);
		load();
		window.dispatchEvent(new CustomEvent("timer-updated"));
	};

	const onPause = async () => {
		await timerService.pause(DEFAULT_WORKSPACE_ID);
		load();
		window.dispatchEvent(new CustomEvent("timer-updated"));
	};

	const onBulkDelete = async () => {
		const ids = Array.from(selectedIds);
		for (const id of ids) {
			await timeEntryService.delete(DEFAULT_WORKSPACE_ID, id);
		}
		setSelectedIds(new Set());
		load();
	};

	const undoDelete = async () => {
		if (!lastDeleted) return;
		// Try to recreate with original fields
		await timeEntryService.create(DEFAULT_WORKSPACE_ID, {
			projectId: lastDeleted.projectId || null,
			description: lastDeleted.description || "",
			startTime: lastDeleted.startTime,
			endTime: lastDeleted.endTime,
			isBillable: !!lastDeleted.isBillable,
			tags: (() => { try { return lastDeleted.tags ? JSON.parse(lastDeleted.tags) : []; } catch { return []; } })()
		});
		setShowUndo(false);
		setLastDeleted(null);
		load();
	};

	const exportCsv = () => {
		const header = ["Description", "Project", "Start", "End", "Duration", "Billable", "Tags"];
		const rows = items.map((e) => {
			const tags = (() => { try { return e.tags ? JSON.parse(e.tags) : []; } catch { return []; } })();
			const duration = formatDuration(e.duration || 0);
			return [
				(e.description || "").replace(/"/g, '""'),
				(e.projectName || "").replace(/"/g, '""'),
				new Date(e.startTime).toLocaleString(),
				new Date(e.endTime).toLocaleString(),
				duration,
				e.isBillable ? "Yes" : "No",
				tags.join("; ")
			];
		});
		const csv = [header, ...rows].map(r => r.map(v => `"${v}"`).join(",")).join("\n");
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "time-entries.csv";
		a.click();
		URL.revokeObjectURL(url);
	};

	function Entry({ e }) {
		const [descText, setDescText] = useState(e.description || "");
		const [projId, setProjId] = useState(e.projectId || null);
		const [date, setDate] = useState(e.startTime?.slice(0, 10) || "");
		const [start, setStart] = useState(e.startTime?.slice(11, 16) || "");
		// For active entries, show current time; otherwise show saved end time
		const getEndTime = () => {
			if (e.status === "active") {
				const now = new Date();
				return now.toTimeString().slice(0, 5);
			}
			return e.endTime?.slice(11, 16) || "";
		};
		const [end, setEnd] = useState(getEndTime);
		const [tagsVals, setTagsVals] = useState(() => {
			try { const t = e.tags ? JSON.parse(e.tags) : []; return Array.isArray(t) ? t : []; } catch { return []; }
		});
		const [billable, setBillable] = useState(!!e.isBillable);
		const [liveSeconds, setLiveSeconds] = useState(() => {
			if (e.status === "active" && e.startTime) {
				return Math.max(0, Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000));
			}
			return e.duration ?? 0;
		});

		useEffect(() => {
			setDescText(e.description || "");
			setProjId(e.projectId || null);
			setDate(e.startTime?.slice(0, 10) || "");
			setStart(e.startTime?.slice(11, 16) || "");
			setEnd(getEndTime());
			try { const t = e.tags ? JSON.parse(e.tags) : []; setTagsVals(Array.isArray(t) ? t : []); } catch { setTagsVals([]); }
			setBillable(!!e.isBillable);
		}, [e.id]);

		useEffect(() => {
			let t;
			if (e.status === "active" && e.startTime) {
				const update = () => {
					setLiveSeconds(Math.max(0, Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000)));
					// Also update end time to current time for active entries
					const now = new Date();
					setEnd(now.toTimeString().slice(0, 5));
				};
				update();
				t = setInterval(update, 1000);
			} else {
				setLiveSeconds(e.duration ?? 0);
			}
			return () => t && clearInterval(t);
		}, [e.status, e.startTime, e.duration]);

		const saveTimes = async () => {
			if (!date || !start || !end) return setEditing(false);
			const startTime = date + "T" + start + ":00.000Z";
			const endTime = date + "T" + end + ":00.000Z";
			const s = new Date(startTime).getTime();
			const en = new Date(endTime).getTime();
			const duration = Math.max(0, Math.floor((en - s) / 1000));
			await timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, {
				description: descText,
				projectId: projId || null,
				isBillable: billable,
				tags: tagsVals,
				startTime,
				endTime,
				duration
			});
			load();
		};

		// Debounced autosave for meta fields (desc, project, billable, tags)
		const metaInit = useRef(false);
		useEffect(() => {
			if (!metaInit.current) { metaInit.current = true; return; }
			const t = setTimeout(() => {
				timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, {
					description: descText,
					projectId: projId || null,
					isBillable: billable,
					tags: tagsVals
				}).catch(() => { });
			}, 500);
			return () => clearTimeout(t);
		}, [descText, projId, billable, tagsVals]);

		// Parse tags for display
		const tagLabel = tagsVals.length > 0 ? tagsVals.join(", ") : "";
		// Get project name from entry
		const projName = e.projectName || "";

		return (
			<>
				{/* Desktop Layout */}
				{/* Desktop Layout */}
				<div className="hidden md:grid
  md:grid-cols-[minmax(260px,1fr)_180px_160px_220px_100px_120px]
  items-center gap-3 px-4 py-2.5
  border-b last:border-b-0 bg-white
  hover:bg-gray-50 transition-colors"
				>
					{/* Description */}
					<div className="min-w-0">
						<input
							className="w-full h-8 px-2 text-sm text-gray-800
				border border-transparent rounded bg-transparent
				hover:border-gray-300 focus:border-blue-400 focus:bg-white
				outline-none truncate"
							placeholder="Add description"
							value={descText}
							onChange={(ev) => setDescText(ev.target.value)}
						/>
					</div>

					{/* Project (NOW immediately after description) */}
					<div className="flex items-center min-w-0">
						{projId ? (
							<span
								className="inline-flex items-center gap-1.5 px-2 py-1
					text-sm rounded border border-gray-200 bg-white
					hover:bg-gray-50 cursor-pointer truncate max-w-full"
							>
								<span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
								<span className="text-cyan-700 font-medium truncate">
									{projName || "Project"}
								</span>
							</span>
						) : (
							<ProjectSelector value={projId} onChange={setProjId} />
						)}
					</div>

					{/* Tags (NOW where project used to be) */}
					<div className="flex items-center min-w-0">
						{tagLabel ? (
							<span
								className="inline-flex items-center px-2.5 py-1
					text-xs font-medium rounded-full
					bg-indigo-50 text-indigo-700
					border border-indigo-100 truncate max-w-full"
								title={tagLabel}
							>
								{tagLabel}
							</span>
						) : (
							<TagSelector value={tagsVals} onChange={setTagsVals} />
						)}
					</div>

					{/* Time + Billable */}
					<div className="flex items-center gap-2 text-sm text-gray-600">
						<button
							className={`p-1 rounded transition-colors
				${billable
									? "bg-blue-600 text-white"
									: "text-gray-400 hover:bg-gray-100"}`}
							onClick={() => setBillable((v) => !v)}
							title={billable ? "Billable" : "Non-billable"}
						>
							<DollarSign className="h-4 w-4" />
						</button>

						<div className="flex items-center gap-1 font-mono">
							<input
								className="w-[48px] h-7 px-1 text-center text-sm
					border border-transparent rounded
					hover:border-gray-300 focus:border-blue-400
					bg-transparent outline-none"
								placeholder="HH:MM"
								value={start}
								onChange={(ev) => setStart(ev.target.value)}
								onBlur={saveTimes}
							/>
							<span className="text-gray-400">–</span>
							<input
								className="w-[48px] h-7 px-1 text-center text-sm
					border border-transparent rounded
					hover:border-gray-300 focus:border-blue-400
					bg-transparent outline-none"
								placeholder="HH:MM"
								value={end}
								onChange={(ev) => setEnd(ev.target.value)}
								onBlur={saveTimes}
							/>
						</div>

						<div className="relative">
							<button
								className="p-1 hover:bg-gray-100 rounded pointer-events-none"
								title="Change date"
							>
								<Calendar className="h-4 w-4 text-gray-400" />
							</button>
							<input
								id={`date-${e.id}`}
								type="date"
								className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
								value={date}
								onChange={(ev) => setDate(ev.target.value)}
								onBlur={saveTimes}
							/>
						</div>
					</div>

					{/* Duration */}
					<div className="font-mono text-sm text-gray-800 text-right tabular-nums">
						{formatDurationWithPref(liveSeconds, timeFormat)}
					</div>

					{/* Actions */}
					<div className="flex items-center justify-end gap-2 pr-1">
						{e.status === "active" ? (
							<button
								className="p-1.5 hover:bg-gray-100 rounded text-gray-600"
								title="Pause"
								onClick={() => onPause()}
							>
								<Pause className="h-4 w-4" />
							</button>
						) : (
							<button
								className="p-1.5 hover:bg-gray-100 rounded text-gray-600"
								title="Continue"
								onClick={() => onResume(e)}
							>
								<Play className="h-4 w-4" />
							</button>
						)}

						<RowMenu
							entry={e}
							onDelete={() => onDelete(e.id)}
							onSplit={async (at) => {
								await timeEntryService.split(DEFAULT_WORKSPACE_ID, e.id, { at });
								load();
							}}
							onDuplicate={async () => {
								await timeEntryService.copy(DEFAULT_WORKSPACE_ID, e.id);
								load();
							}}
						/>
					</div>
				</div>

				{/* Mobile Layout */}
				<div className="md:hidden flex flex-col gap-2 px-4 py-3 border-b last:border-b-0 bg-white">
					{/* Row 1: Description */}
					<input
						className="w-full h-9 px-2 text-sm text-gray-800 border border-gray-200 rounded bg-white focus:border-blue-400 outline-none"
						placeholder="Add description"
						value={descText}
						onChange={(ev) => setDescText(ev.target.value)}
					/>

					{/* Row 2: Project + Tags */}
					<div className="flex items-center gap-2 flex-wrap">
						<ProjectSelector value={projId} onChange={setProjId} />
						{tagLabel && (
							<span className="inline-flex items-center px-2 py-0.5 text-xs rounded-full bg-indigo-50 text-indigo-700">
								{tagLabel}
							</span>
						)}
					</div>

					{/* Row 3: Time + Duration + Actions */}
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2 text-sm text-gray-600">
							<input className="w-16 h-8 px-1 text-center border rounded font-mono text-sm" type="text" placeholder="HH:MM" value={start} onChange={(ev) => setStart(ev.target.value)} onBlur={saveTimes} />
							<span>-</span>
							<input className="w-16 h-8 px-1 text-center border rounded font-mono text-sm" type="text" placeholder="HH:MM" value={end} onChange={(ev) => setEnd(ev.target.value)} onBlur={saveTimes} />
						</div>
						<div className="flex items-center gap-2">
							<span className="font-mono text-sm">{formatDurationWithPref(liveSeconds, timeFormat)}</span>
							<button
								className={`p-1.5 rounded ${billable ? 'bg-blue-600 text-white' : 'text-gray-400'}`}
								onClick={() => setBillable((v) => !v)}
							>
								<DollarSign className="h-4 w-4" />
							</button>
							{e.status === "active" ? (
								<button className="p-1.5 text-gray-600" onClick={() => onPause()}><Pause className="h-4 w-4" /></button>
							) : (
								<button className="p-1.5 text-gray-600" onClick={() => onResume(e)}><Play className="h-4 w-4" /></button>
							)}
							<RowMenu entry={e} onDelete={() => onDelete(e.id)} onSplit={async (at) => {
								await timeEntryService.split(DEFAULT_WORKSPACE_ID, e.id, { at });
								load();
							}} onDuplicate={async () => { await timeEntryService.copy(DEFAULT_WORKSPACE_ID, e.id); load(); }} />
						</div>
					</div>
				</div>
			</>
		);
	}

	function GroupRow({ day, groupKey, group, expanded, onToggle }) {
		const tagsCount = (() => {
			try {
				const t = group.tags ? JSON.parse(group.tags) : [];
				return Array.isArray(t) ? t.length : 0;
			} catch { return 0; }
		})();
		const tagsList = (() => {
			try {
				const t = group.tags ? JSON.parse(group.tags) : [];
				return Array.isArray(t) ? t.join(", ") : "";
			} catch { return ""; }
		})();
		return (
			<div className="bg-white border border-gray-200 rounded-lg shadow-sm">
				{/* Desktop Layout */}
				<div className="hidden md:grid md:grid-cols-[auto_1fr_auto_160px_200px_90px_auto] items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
					{/* Count Badge */}
					<button
						className="h-7 min-w-[2rem] px-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
						title="Show logs"
						onClick={() => onToggle(day + "|" + groupKey)}
					>
						{group.count}
					</button>

					{/* Description */}
					<div className="text-sm text-gray-800 font-medium truncate">
						{group.description || <span className="text-gray-400">(no description)</span>}
					</div>

					{/* Project Badge */}
					<div className="flex items-center">
						{group.projectName && (
							<span className="inline-flex items-center gap-1.5 px-2 py-1 text-sm rounded border border-gray-200 bg-white">
								<span className="w-2 h-2 rounded-full bg-cyan-500 flex-shrink-0"></span>
								<span className="text-cyan-700 font-medium truncate max-w-[120px]">{group.projectName}</span>
							</span>
						)}
					</div>

					{/* Tag Pill */}
					<div className="flex items-center justify-start">
						{tagsList && (
							<span className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 truncate max-w-[150px]" title={tagsList}>
								{tagsList}
							</span>
						)}
					</div>

					{/* Spacer for time column alignment */}
					<div></div>

					{/* Duration */}
					<div className="font-mono text-sm text-gray-800 text-right tabular-nums">
						{formatDurationWithPref(group.totalDuration, timeFormat)}
					</div>

					{/* Billable Icon */}
					<div className="flex items-center justify-center">
						{group.isBillable && (
							<span className="p-1.5 bg-blue-600 text-white rounded">
								<DollarSign className="h-4 w-4" />
							</span>
						)}
					</div>
				</div>

				{/* Mobile Layout */}
				<div className="md:hidden flex items-center justify-between px-4 py-3 hover:bg-gray-50">
					<div className="flex items-center gap-3 min-w-0">
						<button
							className="h-7 min-w-[2rem] px-2 rounded-md bg-blue-600 text-white text-sm font-medium flex-shrink-0"
							onClick={() => onToggle(day + "|" + groupKey)}
						>
							{group.count}
						</button>
						<div className="min-w-0">
							<div className="text-sm font-medium text-gray-800 truncate">
								{group.description || "(no description)"}
							</div>
							{group.projectName && (
								<div className="text-xs text-cyan-700">{group.projectName}</div>
							)}
						</div>
					</div>
					<div className="flex items-center gap-2 flex-shrink-0">
						{group.isBillable && <DollarSign className="h-4 w-4 text-blue-600" />}
						<span className="font-mono text-sm">{formatDurationWithPref(group.totalDuration, timeFormat)}</span>
					</div>
				</div>

				{/* Expanded entries */}
				{expanded && (
					<div className="border-t border-gray-200 bg-gray-50">
						<div className="divide-y divide-gray-200">
							{group.entries.map((e) => <Entry key={e.id} e={e} />)}
						</div>
					</div>
				)}
			</div>
		);
	}

	function buildGroups(rows) {
		const map = new Map();
		for (const e of rows) {
			const descKey = (e.description || "").trim().toLowerCase();
			const projKey = e.projectId || "";
			let tagsKey = "";
			try {
				const t = e.tags ? JSON.parse(e.tags) : [];
				if (Array.isArray(t)) tagsKey = JSON.stringify([...t].sort());
			} catch {
				tagsKey = "";
			}
			const key = JSON.stringify([descKey, projKey, tagsKey]);
			if (!map.has(key)) {
				map.set(key, {
					key,
					description: e.description || "",
					projectId: e.projectId || null,
					projectName: e.projectName || "",
					tags: e.tags || "[]",
					isBillable: !!e.isBillable,
					totalDuration: 0,
					count: 0,
					entries: [],
				});
			}
			const g = map.get(key);
			g.totalDuration += entryDurationSeconds(e);
			g.count += 1;
			g.entries.push(e);
		}
		return Array.from(map.values()).sort((a, b) => {
			const aTs = a.entries[a.entries.length - 1]?.startTime || "";
			const bTs = b.entries[b.entries.length - 1]?.startTime || "";
			return aTs > bTs ? -1 : 1;
		});
	}

	const [expandedGroups, setExpandedGroups] = useState(new Set());
	const toggleGroup = (id) => {
		setExpandedGroups((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id); else next.add(id);
			return next;
		});
	};

	function RowMenu({ entry, onDelete, onSplit, onDuplicate }) {
		const [at, setAt] = useState(entry.endTime?.slice(11, 16) || "");
		const isOpen = openMenuId === entry.id;
		const toggleMenu = () => setOpenMenuId(isOpen ? null : entry.id);
		const closeMenu = () => setOpenMenuId(null);
		return (
			<div className="relative">
				<Button variant="ghost" onClick={toggleMenu} title="More"><MoreVertical className="h-4 w-4" /></Button>
				{isOpen && (
					<div className="absolute right-0 z-50 mt-2 w-44 bg-white border rounded shadow-lg">
						<div className="p-2 border-b">
							<div className="text-xs text-muted-foreground mb-1">Split at</div>
							<div className="flex items-center gap-2">
								<input className="h-8 w-20 border rounded px-2" placeholder="HH:MM" value={at} onChange={(e) => setAt(e.target.value)} />
								<Button size="sm" onClick={() => { onSplit(at); closeMenu(); }}>Split</Button>
							</div>
						</div>
						<button className="w-full text-left px-3 py-2 hover:bg-accent" onClick={() => { onDuplicate(); closeMenu(); }}>Duplicate</button>
						<button className="w-full text-left px-3 py-2 text-red-600 hover:bg-accent" onClick={() => { onDelete(); closeMenu(); }}>Delete</button>
					</div>
				)}
			</div>
		);
	}

	if (loading) {
		return <div className="text-sm text-muted-foreground">Loading today’s entries…</div>;
	}
	if (error) {
		return <div className="text-sm text-destructive">Failed to load: {error}</div>;
	}
	if (items.length === 0) {
		return (
			<div className="flex justify-center">
				<Card className="w-full max-w-md">
					<CardContent className="py-8 text-center space-y-3">
						<div className="mx-auto h-10 w-10">🕒</div>
						<div className="text-sm text-muted-foreground">Let’s start tracking!</div>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="space-y-2">
			{/* <div className="bg-white border rounded-md p-3 flex flex-wrap gap-2 items-center">
				<div className="flex items-center gap-2">
					<span className="text-xs text-muted-foreground">From</span>
					<input type="date" className="h-9 border rounded px-2" value={start} onChange={(e) => setStart(e.target.value)} />
					<span className="text-xs text-muted-foreground">To</span>
					<input type="date" className="h-9 border rounded px-2" value={end} onChange={(e) => setEnd(e.target.value)} />
				</div>
				<input className="h-9 border rounded px-2" placeholder="Project ID" value={projectId} onChange={(e) => setProjectId(e.target.value)} />
				<input className="h-9 border rounded px-2" placeholder="Client ID" value={clientId} onChange={(e) => setClientId(e.target.value)} />
				<input className="h-9 border rounded px-2" placeholder="Tag contains" value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} />
				<Button size="sm" onClick={load}>Apply</Button>
			</div> */}
			{/* Header with week total */}
			<div className="flex items-center justify-between text-sm text-gray-700">
				<div className="font-medium">This week</div>
				<div>Week total:&nbsp;<span className="font-medium">{formatDurationWithPref(items.reduce((s, r) => s + entryDurationSeconds(r), 0), timeFormat)}</span></div>
			</div>

			{/* Group by day with headers, then show grouped rows with count and expandable details */}
			{Object.entries(groupByDay(items)).map(([day, rows]) => {
				const groups = buildGroups(rows);
				return (
					<div key={day} className="space-y-2">
						<div className="flex items-center justify-between bg-gray-100 text-gray-700 rounded px-3 py-2">
							<div className="font-medium">{dayLabel(day)}</div>
							<div className="text-sm">Total:&nbsp;<span className="font-medium">{formatDurationWithPref(rows.reduce((s, r) => s + entryDurationSeconds(r), 0), timeFormat)}</span></div>
						</div>
						{groups.map((g) => (
							g.count > 1
								? <GroupRow
									key={g.key}
									day={day}
									groupKey={g.key}
									group={g}
									expanded={expandedGroups.has(day + "|" + g.key)}
									onToggle={toggleGroup}
								/>
								: <div key={g.entries[0].id} className="bg-white border border-gray-200 rounded-lg shadow-sm"><Entry e={g.entries[0]} /></div>
						))}
					</div>
				);
			})}

			{showUndo && (
				<div className="fixed bottom-4 right-4 bg-emerald-600 text-white rounded-md shadow px-4 py-3 flex items-center gap-3">
					<span>Entry deleted</span>
					<Button size="sm" variant="secondary" onClick={undoDelete}>Undo</Button>
				</div>
			)}
		</div>
	);
}

function groupByDay(rows) {
	const map = {};
	for (const r of rows) {
		const day = yyyyMmDd(r.startTime);
		if (!map[day]) map[day] = [];
		map[day].push(r);
	}
	// preserve order by day descending
	return Object.fromEntries(Object.keys(map).sort((a, b) => (a > b ? -1 : 1)).map((k) => [k, map[k]]));
}