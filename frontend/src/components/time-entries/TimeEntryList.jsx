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
			.catch(() => {});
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
		const [end, setEnd] = useState(e.endTime?.slice(11, 16) || "");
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
			setEnd(e.endTime?.slice(11, 16) || "");
			try { const t = e.tags ? JSON.parse(e.tags) : []; setTagsVals(Array.isArray(t) ? t : []); } catch { setTagsVals([]); }
			setBillable(!!e.isBillable);
		}, [e.id]);

		useEffect(() => {
			let t;
			if (e.status === "active" && e.startTime) {
				const update = () => setLiveSeconds(Math.max(0, Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000)));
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
				}).catch(() => {});
			}, 500);
			return () => clearTimeout(t);
		}, [descText, projId, billable, tagsVals]);

		return (
			<div className="flex items-center justify-between px-3 py-2 border-b last:border-b-0">
				{/* Left block: description + project */}
				<div className="flex-1 min-w-0 flex items-center gap-3">
					<input
						className="h-8 px-2 text-sm w-[22rem] max-w-full border border-transparent rounded bg-transparent hover:border-muted focus:border-muted focus:bg-white outline-none"
						placeholder="Add description"
						value={descText}
						onChange={(ev) => setDescText(ev.target.value)}
					/>
					<ProjectSelector value={projId} onChange={setProjId} />
				</div>

				{/* Middle: date + times */}
				<div className="flex items-center gap-3 text-xs text-muted-foreground">
					<div className="flex items-center gap-2">
						<Calendar className="h-4 w-4" />
						<input className="h-7 border rounded px-2" type="date" value={date} onChange={(ev) => setDate(ev.target.value)} onBlur={saveTimes} />
					</div>
					<div className="flex items-center gap-1">
						<input className="h-9 w-20 border rounded px-2 text-sm" type="time" value={start} onChange={(e) => setStart(e.target.value)} onBlur={saveTimes} />
						<span>-</span>
						<input className="h-9 w-20 border rounded px-2 text-sm" type="time" value={end} onChange={(e) => setEnd(e.target.value)} onBlur={saveTimes} />
					</div>
				</div>

				{/* Right: duration + actions */}
				<div className="ml-4 flex items-center gap-2">
					<div className="font-mono text-base w-24 text-right">{formatDurationWithPref(liveSeconds, timeFormat)}</div>
					<TagSelector value={tagsVals} onChange={setTagsVals} />
					<Button variant={billable ? "default" : "outline"} size="icon" className="h-7 w-7" onClick={() => setBillable((v) => !v)} title={billable ? "Billable" : "Non-billable"}>
						<DollarSign className="h-4 w-4" />
					</Button>
					{e.status === "active" ? (
						<Button variant="ghost" size="icon" className="h-7 w-7" title="Pause" onClick={() => onPause()}><Pause className="h-4 w-4" /></Button>
					) : (
						<Button variant="ghost" size="icon" className="h-7 w-7" title="Continue" onClick={() => onResume(e)}><Play className="h-4 w-4" /></Button>
					)}
					<RowMenu entry={e} onDelete={() => onDelete(e.id)} onSplit={async (at) => {
						await timeEntryService.split(DEFAULT_WORKSPACE_ID, e.id, { at });
						load();
					}} onDuplicate={async () => { await timeEntryService.copy(DEFAULT_WORKSPACE_ID, e.id); load(); }} />
				</div>
			</div>
		);
	}

	function GroupRow({ day, groupKey, group, expanded, onToggle }) {
		const tagsCount = (() => {
			try {
				const t = group.tags ? JSON.parse(group.tags) : [];
				return Array.isArray(t) ? t.length : 0;
			} catch { return 0; }
		})();
		return (
			<div className="bg-white border rounded-md">
				<div className="flex items-center justify-between px-3 py-2">
					<div className="min-w-0 flex items-center gap-3">
						<button
							className="h-6 min-w-[1.5rem] px-1 rounded bg-primary text-white text-xs"
							title="Show logs"
							onClick={() => onToggle(day + "|" + groupKey)}
						>
							{group.count}
						</button>
						<div className="text-sm font-medium truncate flex items-center gap-2">
							{group.projectName && (
								<span className="inline-flex items-center gap-1 text-muted-foreground text-xs">
									<FolderKanban className="h-3 w-3" /> {group.projectName}
								</span>
							)}
							<span className="truncate">{group.description || "(no description)"}</span>
						</div>
					</div>
					<div className="flex items-center gap-3">
						<div className="flex items-center gap-2 text-muted-foreground">
							{tagsCount > 0 && (
								<span className="inline-flex items-center gap-1 text-xs">
									<Tag className="h-3 w-3" /> {tagsCount}
								</span>
							)}
							{group.isBillable ? <DollarSign className="h-4 w-4 text-emerald-600" /> : null}
						</div>
						<div className="font-mono text-sm">{formatDurationWithPref(group.totalDuration, timeFormat)}</div>
					</div>
				</div>
				{expanded && (
					<div className="border-t">
						<div className="p-2 space-y-2">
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
		const [open, setOpen] = useState(false);
		const [at, setAt] = useState(entry.endTime?.slice(11, 16) || "");
		return (
			<div className="relative">
				<Button variant="ghost" onClick={() => setOpen((v) => !v)} title="More"><MoreVertical className="h-4 w-4" /></Button>
				{open && (
					<div className="absolute right-0 z-10 mt-2 w-44 bg-white border rounded shadow">
						<div className="p-2 border-b">
							<div className="text-xs text-muted-foreground mb-1">Split at</div>
							<div className="flex items-center gap-2">
								<input className="h-8 w-20 border rounded px-2" placeholder="HH:MM" value={at} onChange={(e) => setAt(e.target.value)} />
								<Button size="sm" onClick={() => { onSplit(at); setOpen(false); }}>Split</Button>
							</div>
						</div>
						<button className="w-full text-left px-3 py-2 hover:bg-accent" onClick={() => { onDuplicate(); setOpen(false); }}>Duplicate</button>
						<button className="w-full text-left px-3 py-2 text-red-600 hover:bg-accent" onClick={() => { onDelete(); setOpen(false); }}>Delete</button>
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
			<div className="bg-white border rounded-md p-3 flex flex-wrap gap-2 items-center">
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
			</div>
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
								: <Entry key={g.entries[0].id} e={g.entries[0]} />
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


