import { useEffect, useState, useRef, useCallback } from "react";
import { cn } from "../../lib/utils";
import { timeEntryService } from "../../services/timeEntryService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { formatDuration, formatDurationWithPref, normalizeTimeInput } from "../../utils/dateUtils";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { DollarSign, Play, Pause, MoreVertical, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { timerService } from "../../services/timerService";
import ProjectSelector from "../projects/ProjectSelector";
import TagSelector from "../tags/TagSelector";

function getTodayLocal() {
	const d = new Date();
	const year = d.getFullYear();
	const month = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function yyyyMmDd(iso) {
	return iso ? iso.slice(0, 10) : "";
}

function toLocalTime(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	const hh = String(d.getHours()).padStart(2, "0");
	const mm = String(d.getMinutes()).padStart(2, "0");
	return `${hh}:${mm}`;
}

function toLocalDate(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	const year = d.getFullYear();
	const month = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function dayLabel(isoDay) {
	const today = new Date();
	const ymdToday = today.toISOString().slice(0, 10);
	const yesterday = new Date(today);
	yesterday.setDate(today.getDate() - 1);
	const ymdYesterday = yesterday.toISOString().slice(0, 10);

	if (isoDay === ymdToday) return "Today";
	if (isoDay === ymdYesterday) return "Yesterday";

	// For other dates, show format like "Tuesday, Jan 14"
	const d = new Date(isoDay + "T00:00:00");
	const weekday = d.toLocaleDateString(undefined, { weekday: "long" });
	const monthDay = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
	return `${weekday}, ${monthDay}`;
}

function startOfWeek(dateStr) {
	const d = new Date(dateStr + "T00:00:00");
	const day = d.getDay();
	const diff = (day === 0 ? -6 : 1) - day; // Monday as first day
	d.setDate(d.getDate() + diff);
	return d.toISOString().slice(0, 10);
}

function getWeekLabel(isoDay) {
	const today = getTodayLocal();
	const thisWeekStart = startOfWeek(today);
	const lastWeekDate = new Date(new Date(thisWeekStart).getTime() - 7 * 24 * 60 * 60 * 1000);
	const lastWeekStart = lastWeekDate.toISOString().slice(0, 10);
	const dayWeekStart = startOfWeek(isoDay);

	if (dayWeekStart === thisWeekStart) return "This week";
	if (dayWeekStart === lastWeekStart) return "Last week";

	const weekDate = new Date(dayWeekStart + "T00:00:00");
	return `Week of ${weekDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

// Helper to safely parse tags
function parseTags(tags) {
	if (Array.isArray(tags)) return tags;
	return [];
}

// Helper: dynamic duration for active entries
function entryDurationSeconds(e) {
	if (e.status === "active" && e.startTime) {
		return Math.max(0, Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000) - (e.breakDuration || 0));
	}
	return e.duration ?? 0;
}

// --- Grouping Helpers ---
function getGroupSignature(e) {
	if (e.status === 'active') return `active-${e.id}`; // Never group active
	const tagSig = (e.tags || []).map(t => t.id || t.name).sort().join('|');
	return `${e.description || ""}|${e.projectId || ""}|${tagSig}|${!!e.isBillable}`;
}

function groupDayEntries(entries) {
	const groups = [];
	const map = new Map();

	entries.forEach(e => {
		if (e.status === 'active') {
			groups.push({ type: 'single', entry: e });
			return;
		}

		const sig = getGroupSignature(e);
		if (!map.has(sig)) {
			const group = {
				type: 'group',
				signature: sig,
				entries: [e],
				description: e.description,
				projectId: e.projectId,
				tags: e.tags,
				isBillable: e.isBillable,
				startTime: e.startTime,
				endTime: e.endTime,
				duration: 0
			};
			map.set(sig, group);
			groups.push(group);
		} else {
			map.get(sig).entries.push(e);
		}
	});

	return groups.map(g => {
		if (g.type === 'group' && g.entries.length === 1) {
			return { type: 'single', entry: g.entries[0] };
		}
		if (g.type === 'group') {
			const sorted = g.entries.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
			g.startTime = sorted[sorted.length - 1].startTime; // Earliest
			g.endTime = sorted[0].endTime; // Latest
			g.duration = g.entries.reduce((sum, e) => sum + (e.duration || 0), 0);
		}
		return g;
	});
}

// --- Sub-Components ---

function GroupRow({ group, timeFormat, onResume, renderEntry }) {
	const [expanded, setExpanded] = useState(false);
	const count = group.entries.length;
	const { description, projectId, tags, isBillable, duration, startTime, endTime } = group;

	// Use first entry as representative for "resume"
	const representative = group.entries[0];

	return (
		<div className="border-b last:border-b-0">
			{/* Group Header Row */}
			<div className="
				group bg-white px-3 md:px-4 py-3 md:py-2.5
				hover:bg-gray-50 hover:shadow-sm
				transition-all duration-150 ease-out
			">
				<div className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_140px_120px_180px_90px_100px] xl:grid-cols-[minmax(220px,1fr)_170px_150px_220px_100px_110px] md:items-center md:gap-3">

					{/* Description + Count Badge */}
					<div className="flex items-center gap-3 min-w-0 mb-2 md:mb-0 cursor-pointer" onClick={() => setExpanded(!expanded)}>
						<div className="flex items-center justify-center w-6 h-6 border rounded bg-white text-xs text-sky-600 font-semibold shadow-sm flex-shrink-0">
							{count}
						</div>
						<span className="text-sm text-gray-800 truncate font-medium">
							{description || "(no description)"}
						</span>
					</div>

					{/* Project (Read Only) */}
					<div className="mb-2 md:mb-0 flex items-center min-w-0 opacity-80 pointer-events-none">
						<ProjectSelector value={projectId} readOnly />
					</div>

					{/* Tags (Read Only) */}
					<div className="mb-2 md:mb-0 flex items-center min-w-0 opacity-80 pointer-events-none">
						<TagSelector value={tags || []} workspaceId={DEFAULT_WORKSPACE_ID} readOnly />
					</div>

					{/* Billable + Time Range (Read Only / Static) */}
					<div className="flex items-center gap-2 mb-2 md:mb-0 text-sm text-gray-600">
						<div className={`p-1 rounded flex-shrink-0 ${isBillable ? "text-sky-600" : "text-gray-300"}`}>
							<DollarSign className="h-4 w-4" />
						</div>
						<div className="font-mono text-xs md:text-sm text-gray-400">
							{toLocalTime(startTime)} – {toLocalTime(endTime)}
						</div>
					</div>

					{/* Duration (Total) */}
					<div className="font-mono text-sm text-gray-800 text-right tabular-nums font-semibold">
						{formatDurationWithPref(duration, timeFormat)}
					</div>

					{/* Actions: Resume + Expand Toggle */}
					<div className="flex items-center justify-end gap-1">
						<button
							className="p-1.5 hover:bg-gray-100 rounded text-gray-500"
							onClick={(e) => { e.stopPropagation(); onResume(representative); }}
							title="Continue"
						>
							<Play className="h-4 w-4" />
						</button>
						<button
							className="p-1.5 hover:bg-gray-100 rounded text-gray-400"
							onClick={() => setExpanded(!expanded)}
						>
							{expanded ? <ChevronLeft className="h-4 w-4 -rotate-90" /> : <ChevronLeft className="h-4 w-4 rotate-0" />}
						</button>
					</div>
				</div>
			</div>

			{/* Children */}
			{expanded && (
				<div className="pl-0 md:pl-0 border-t border-gray-100 bg-gray-50/30">
					{group.entries.map((entry) => (
						<div key={entry.id} className="relative">
							{renderEntry(entry)}
						</div>
					))}
				</div>
			)}
		</div>
	);
}

function RowMenu({ entry, onDelete, onSplit, onDuplicate, openMenuId, setOpenMenuId }) {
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

// Entry component renders individual time entry rows

function Entry({ e, timeFormat, onUpdate, onDelete, onDuplicate, onSplit, onResume, onPause, openMenuId, setOpenMenuId }) {
	const [descText, setDescText] = useState(e.description || "");
	const [projId, setProjId] = useState(e.projectId || null);
	const [date, setDate] = useState(toLocalDate(e.startTime));
	const [start, setStart] = useState(toLocalTime(e.startTime));

	const getEndTime = () => {
		if (e.status === "active") return "";
		return toLocalTime(e.endTime);
	};
	const [end, setEnd] = useState(getEndTime);
	const [tagsVals, setTagsVals] = useState(parseTags(e.tags));
	const [billable, setBillable] = useState(!!e.isBillable);
	const [liveSeconds, setLiveSeconds] = useState(entryDurationSeconds(e));

	const [isTagsOpen, setIsTagsOpen] = useState(false);
	const [isProjectOpen, setIsProjectOpen] = useState(false);
	const isDropdownOpen = isTagsOpen || isProjectOpen || (openMenuId === e.id);

	// Sync local state when props change (e.g. from background update or parent refresh)
	useEffect(() => {
		setDescText(e.description || "");
		setProjId(e.projectId || null);
		setDate(toLocalDate(e.startTime));
		setStart(toLocalTime(e.startTime));
		setEnd(getEndTime());
		setTagsVals(parseTags(e.tags));
		setBillable(!!e.isBillable);
	}, [e.id, e.startTime, e.endTime, e.status, e.description, e.projectId, e.tags, e.isBillable]);

	useEffect(() => {
		let t;
		if (e.status === "active" && e.startTime) {
			const update = () => {
				setLiveSeconds(entryDurationSeconds(e));
			};
			update();
			t = setInterval(update, 1000);
		} else {
			setLiveSeconds(e.duration ?? 0);
		}
		return () => t && clearInterval(t);
	}, [e.status, e.startTime, e.duration]);

	const saveTimes = async () => {
		const normStart = normalizeTimeInput(start);
		const normEnd = normalizeTimeInput(end);
		if (normStart !== start) setStart(normStart);
		if (normEnd !== end) setEnd(normEnd);
		if (!date || !normStart || !normEnd) return;

		const startDate = new Date(`${date}T${normStart}`);
		const endDate = new Date(`${date}T${normEnd}`);
		if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
			alert("Invalid start or end time");
			return;
		}
		if (endDate.getTime() <= startDate.getTime()) {
			alert("End time must be after start time on the same day");
			return;
		}

		const startTime = startDate.toISOString();
		const endTime = endDate.toISOString();

		// Optimistic update
		const updates = { startTime, endTime };
		onUpdate(e.id, updates);

		try {
			await timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, {
				description: descText, // ensure desc is consistent
				projectId: projId || null,
				isBillable: billable,
				tags: tagsVals,
				...updates
			});
		} catch (err) {
			console.error("Failed to update times", err);
			// Revert done via parent re-fetch if needed, or we could handle revert here
		}
	};

	const handleTimeKeyDown = (which) => (ev) => {
		if (ev.key === "Enter") {
			ev.preventDefault();
			if (which === "start") {
				const norm = normalizeTimeInput(start);
				if (norm !== start) setStart(norm);
			} else if (which === "end") {
				const norm = normalizeTimeInput(end);
				if (norm !== end) setEnd(norm);
			}
			saveTimes();
		}
	};

	// Debounced autosave for description
	const metaInit = useRef(false);
	useEffect(() => {
		if (!metaInit.current) { metaInit.current = true; return; }
		const t = setTimeout(() => {
			// Optimistic
			onUpdate(e.id, { description: descText });

			timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, {
				description: descText
			}).catch(() => { });
		}, 1000);
		return () => clearTimeout(t);
	}, [descText]);

	return (
		<div className={cn(
			"group border-b last:border-b-0 bg-white px-3 md:px-4 py-3 md:py-2.5",
			"active:bg-gray-100 md:active:bg-gray-50",
			"md:hover:bg-gray-50 md:hover:scale-[1.01] md:hover:shadow-sm",
			"transition-all duration-150 ease-out touch-manipulation",
			isDropdownOpen ? "relative z-50" : "relative z-0"
		)}>
			{/* Unified Responsive Layout */}
			<div className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_140px_120px_180px_90px_100px] xl:grid-cols-[minmax(220px,1fr)_170px_150px_220px_100px_110px] md:items-center md:gap-3">

				{/* Row 1: Description + Duration (mobile) / Description only (desktop) */}
				<div className="flex items-center justify-between md:block mb-2 md:mb-0 min-w-0">
					<input
						className="flex-1 md:w-full h-8 px-2 text-sm text-gray-800
							border border-transparent rounded bg-transparent
							hover:border-gray-300 focus:border-sky-400 focus:bg-white
							outline-none truncate"
						placeholder="Add description"
						value={descText}
						onChange={(ev) => setDescText(ev.target.value)}
					/>
					{/* Duration - visible only on mobile */}
					<div className="md:hidden font-mono text-sm text-gray-700 ml-3 tabular-nums whitespace-nowrap flex-shrink-0">
						{formatDurationWithPref(liveSeconds, timeFormat)}
					</div>
				</div>

				{/* Row 2: Project */}
				<div className="mb-2 md:mb-0 flex items-center min-w-0">
					<ProjectSelector
						value={projId}
						onChange={(newPid) => {
							setProjId(newPid);
							onUpdate(e.id, { projectId: newPid });
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { projectId: newPid }).catch(console.error);
						}}
						onOpenChange={setIsProjectOpen}
					/>
				</div>

				{/* Row 3: Tags */}
				<div className="mb-2 md:mb-0 flex items-center min-w-0">
					<TagSelector
						value={tagsVals || []}
						workspaceId={DEFAULT_WORKSPACE_ID}
						onChange={(newTags) => {
							setTagsVals(newTags);
							onUpdate(e.id, { tags: newTags });
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { tags: newTags }).catch(console.error);
						}}
						onOpenChange={setIsTagsOpen}
					/>
				</div>

				{/* Row 4: Billable + Time */}
				<div className="flex items-center gap-2 mb-2 md:mb-0 text-sm text-gray-600">
					<button
						className={`p-1.5 md:p-1 rounded transition-colors flex-shrink-0 touch-manipulation min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 flex items-center justify-center
							${billable ? "bg-sky-600 text-white" : "text-gray-400 active:bg-gray-200 md:hover:bg-gray-100"}`}
						onClick={() => {
							const next = !billable;
							setBillable(next);
							onUpdate(e.id, { isBillable: next });
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { isBillable: next }).catch(console.error);
						}}
						title={billable ? "Billable" : "Non-billable"}
					>
						<DollarSign className="h-4 w-4" />
					</button>

					<div className="flex items-center gap-1 font-mono text-xs md:text-sm">
						<input
							className="w-14 md:w-[56px] h-8 md:h-7 px-2 text-center
								border border-transparent rounded
								hover:border-gray-300 focus:border-sky-400
								bg-transparent outline-none disabled:text-gray-400"
							placeholder="HH:MM"
							value={start}
							onChange={(ev) => setStart(ev.target.value)}
							onBlur={saveTimes}
							onKeyDown={handleTimeKeyDown("start")}
							disabled={e.status === "active"}
						/>
						<span className="text-gray-400">–</span>
						<input
							className="w-14 md:w-[56px] h-8 md:h-7 px-2 text-center
								border border-transparent rounded
								hover:border-gray-300 focus:border-sky-400
								bg-transparent outline-none disabled:text-gray-400"
							placeholder="HH:MM"
							value={end}
							onChange={(ev) => setEnd(ev.target.value)}
							onBlur={saveTimes}
							onKeyDown={handleTimeKeyDown("end")}
							disabled={e.status === "active"}
						/>
					</div>

					{/* Date picker - hidden on large screens */}
					<div className="relative lg:hidden">
						<button
							className="p-1 hover:bg-gray-100 rounded pointer-events-none min-h-[44px] min-w-[44px] flex items-center justify-center"
							title="Change date"
						>
							<Calendar className="h-4 w-4 text-gray-400" />
						</button>
						<input
							id={`date-${e.id}`}
							type="date"
							className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
							value={date}
							onChange={(ev) => setDate(ev.target.value)}
							onBlur={saveTimes}
							disabled={e.status === "active"}
						/>
					</div>
				</div>

				{/* Duration - desktop only */}
				<div className="hidden md:block font-mono text-sm text-gray-800 text-right tabular-nums">
					{formatDurationWithPref(liveSeconds, timeFormat)}
				</div>

				{/* Actions - Play/Pause + More menu */}
				<div className="flex items-center justify-end gap-1 -mt-2 md:mt-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
					{e.status === "active" ? (
						<button
							className="p-1.5 md:p-1 hover:bg-gray-100 active:bg-gray-200 rounded text-gray-600 touch-manipulation min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 flex items-center justify-center"
							title="Pause"
							onClick={() => onPause()}
						>
							<Pause className="h-4 w-4" />
						</button>
					) : (
						<button
							className="p-1.5 md:p-1 hover:bg-gray-100 active:bg-gray-200 rounded text-gray-600 touch-manipulation min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 flex items-center justify-center"
							title="Continue"
							onClick={() => onResume(e)}
						>
							<Play className="h-4 w-4" />
						</button>
					)}

					<RowMenu
						entry={e}
						onDelete={() => onDelete(e.id)}
						onSplit={onSplit}
						onDuplicate={onDuplicate}
						openMenuId={openMenuId}
						setOpenMenuId={setOpenMenuId}
					/>
				</div>
			</div>
		</div>
	);
}



// --- Main Component ---

export default function TimeEntryList() {
	const [items, setItems] = useState([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(null);
	const [lastDeleted, setLastDeleted] = useState(null);
	const [showUndo, setShowUndo] = useState(false);
	const [selectedIds, setSelectedIds] = useState(new Set());
	const [openMenuId, setOpenMenuId] = useState(null);

	// Pagination state
	const [currentPage, setCurrentPage] = useState(1);
	const [itemsPerPage, setItemsPerPage] = useState(50);

	// Filters - default 30 days
	const [start, setStart] = useState(() => {
		const d = new Date();
		d.setDate(d.getDate() - 30);
		return d.toISOString().slice(0, 10);
	});
	const [end, setEnd] = useState(getTodayLocal());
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
			setError(null);
			const params = new URLSearchParams();
			if (start) params.set("start", start);
			if (end) params.set("end", end);
			if (projectId) params.set("projectId", projectId);
			if (clientId) params.set("clientId", clientId);
			if (tagFilter) params.set("tag", tagFilter);
			const res = await fetch(`/api/workspaces/${DEFAULT_WORKSPACE_ID}/time-entries?${params.toString()}`).then(r => r.json());
			setItems(res?.timeEntries || []);
		} catch (e) {
			console.error('Error loading entries:', e);
			setError(String(e));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, [start, end, projectId, clientId, tagFilter]);

	// Refresh on global timer updates ONLY IF it's likely a start/stop event
	// Inline edits now DO NOT emit 'timer-updated' from Entry
	useEffect(() => {
		function onUpdate() { load(); }
		window.addEventListener("timer-updated", onUpdate);
		return () => window.removeEventListener("timer-updated", onUpdate);
	}, []);

	const handleEntryUpdate = (id, changes) => {
		setItems(prevItems => prevItems.map(item =>
			item.id === id ? { ...item, ...changes } : item
		));
	};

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
		await timeEntryService.create(DEFAULT_WORKSPACE_ID, {
			projectId: lastDeleted.projectId || null,
			description: lastDeleted.description || "",
			startTime: lastDeleted.startTime,
			endTime: lastDeleted.endTime,
			isBillable: !!lastDeleted.isBillable,
			tags: parseTags(lastDeleted.tags)
		});
		setShowUndo(false);
		setLastDeleted(null);
		load();
	};

	if (loading) {
		return (
			<div className="flex justify-center py-8">
				<div className="text-sm text-gray-500">Loading time entries...</div>
			</div>
		);
	}
	if (error) {
		return (
			<div className="flex justify-center py-8">
				<Card className="w-full max-w-md">
					<CardContent className="py-6 text-center space-y-3">
						<div className="text-sm text-red-600">Failed to load: {error}</div>
						<Button size="sm" onClick={load}>Retry</Button>
					</CardContent>
				</Card>
			</div>
		);
	}
	if (items.length === 0) {
		return (
			<div className="flex justify-center py-8">
				<Card className="w-full max-w-md">
					<CardContent className="py-8 text-center space-y-3">
						<div className="mx-auto text-5xl">🕒</div>
						<div className="text-base font-medium text-gray-700">Let's start tracking!</div>
						<div className="text-sm text-gray-500">Create your first time entry using the timer above</div>
					</CardContent>
				</Card>
			</div>
		);
	}

	// Group entries by week, then by day (like Clockify)
	const groupedByWeek = {};
	items.forEach(entry => {
		const dayKey = yyyyMmDd(entry.startTime);
		const weekKey = startOfWeek(dayKey);

		if (!groupedByWeek[weekKey]) {
			groupedByWeek[weekKey] = {
				label: getWeekLabel(dayKey),
				days: {}
			};
		}

		if (!groupedByWeek[weekKey].days[dayKey]) {
			groupedByWeek[weekKey].days[dayKey] = [];
		}

		groupedByWeek[weekKey].days[dayKey].push(entry);
	});

	// Sort weeks in descending order (newest first)
	const sortedWeeks = Object.keys(groupedByWeek).sort((a, b) => b.localeCompare(a));

	// Calculate pagination
	const totalItems = items.length;
	const totalPages = Math.ceil(totalItems / itemsPerPage);
	const startIndex = (currentPage - 1) * itemsPerPage;
	const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

	return (
		<div className="flex flex-col min-h-[calc(100vh-200px)]">
			<div className="flex-1">
				{sortedWeeks.map(weekKey => {
					const week = groupedByWeek[weekKey];
					const weekTotal = Object.values(week.days)
						.flat()
						.reduce((sum, e) => sum + entryDurationSeconds(e), 0);
					const sortedDays = Object.keys(week.days).sort((a, b) => b.localeCompare(a));

					return (
						<div key={weekKey} className="mb-4">
							{/* Week Header */}
							<div className="flex items-center justify-between px-3 md:px-4 py-2 bg-gray-100/50 border-y border-gray-200">
								<div className="text-xs md:text-sm font-semibold text-gray-700">{week.label}</div>
								<div className="text-[10px] md:text-xs font-medium text-gray-600 tabular-nums">
									<span className="hidden md:inline">Week total: </span>
									<span className="font-semibold text-gray-800">{formatDurationWithPref(weekTotal, timeFormat)}</span>
								</div>
							</div>

							{/* Days within week */}
							{sortedDays.map(dayKey => {
								const dayEntries = week.days[dayKey];
								const dayTotal = dayEntries.reduce((sum, e) => sum + entryDurationSeconds(e), 0);

								return (
									<div key={dayKey}>
										{/* Date Header */}
										<div className="flex items-center justify-between bg-gray-50 border-b border-gray-200 px-3 md:px-4 py-2">
											<div className="text-xs md:text-sm font-semibold text-gray-700">
												{dayLabel(dayKey)}
											</div>
											<div className="text-[10px] md:text-xs font-medium text-gray-600 tabular-nums">
												{formatDurationWithPref(dayTotal, timeFormat)}
											</div>
										</div>

										{/* Grouped or Individual Rows */}
										<div>
											{groupDayEntries(dayEntries).map((item) => {
												if (item.type === 'single') {
													return (
														<Entry
															key={item.entry.id}
															e={item.entry}
															timeFormat={timeFormat}
															onUpdate={handleEntryUpdate}
															onDelete={onDelete}
															onSplit={async (at) => {
																await timeEntryService.split(DEFAULT_WORKSPACE_ID, item.entry.id, { at });
																load();
															}}
															onDuplicate={async () => {
																await timeEntryService.copy(DEFAULT_WORKSPACE_ID, item.entry.id);
																load();
															}}
															onResume={onResume}
															onPause={onPause}
															openMenuId={openMenuId}
															setOpenMenuId={setOpenMenuId}
														/>
													);
												} else {
													return (
														<GroupRow
															key={item.signature}
															group={item}
															timeFormat={timeFormat}
															onResume={onResume}
															renderEntry={(entry) => (
																<Entry
																	key={entry.id}
																	e={entry}
																	timeFormat={timeFormat}
																	onUpdate={handleEntryUpdate}
																	onDelete={onDelete}
																	onSplit={async (at) => {
																		await timeEntryService.split(DEFAULT_WORKSPACE_ID, entry.id, { at });
																		load();
																	}}
																	onDuplicate={async () => {
																		await timeEntryService.copy(DEFAULT_WORKSPACE_ID, entry.id);
																		load();
																	}}
																	onResume={onResume}
																	onPause={onPause}
																	openMenuId={openMenuId}
																	setOpenMenuId={setOpenMenuId}
																/>
															)}
														/>
													);
												}
											})}
										</div>
									</div>
								);
							})}
						</div>
					);
				})}
			</div>

			{/* Pagination Footer */}
			<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-3 md:px-4 py-3 border-t border-gray-200 bg-white mt-auto">
				<div className="flex items-center gap-3 text-xs md:text-sm text-gray-600 w-full sm:w-auto">
					<span className="whitespace-nowrap">
						{startIndex + 1}–{endIndex} of {totalItems}
					</span>

					<div className="flex items-center gap-2">
						<button
							onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
							disabled={currentPage === 1}
							className="p-1.5 md:p-1 rounded hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors touch-manipulation min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 flex items-center justify-center"
							title="Previous"
						>
							<ChevronLeft className="h-3.5 w-3.5 md:h-4 md:w-4" />
						</button>
						<button
							onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
							disabled={currentPage === totalPages}
							className="p-1.5 md:p-1 rounded hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors touch-manipulation min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 flex items-center justify-center"
							title="Next"
						>
							<ChevronRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
						</button>
					</div>
				</div>

				<div className="flex items-center gap-2 text-xs md:text-sm text-gray-600 w-full sm:w-auto justify-between sm:justify-start">
					<span className="hidden sm:inline">Items per page:</span>
					<span className="sm:hidden text-gray-500">Per page:</span>
					<select
						value={itemsPerPage}
						onChange={(e) => {
							setItemsPerPage(Number(e.target.value));
							setCurrentPage(1); // Reset to first page
						}}
						className="h-8 px-2 border border-gray-300 rounded text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent touch-manipulation"
					>
						<option value={10}>10</option>
						<option value={25}>25</option>
						<option value={50}>50</option>
						<option value={100}>100</option>
					</select>
				</div>
			</div>

			{showUndo && (
				<div className="fixed bottom-4 right-4 bg-emerald-600 text-white rounded-md shadow-lg px-4 py-3 flex items-center gap-3 z-50 animate-in slide-in-from-bottom-4 fade-in duration-200">
					<span className="text-sm">Entry deleted</span>
					<Button size="sm" variant="secondary" onClick={undoDelete}>Undo</Button>
				</div>
			)}
		</div>
	);
}
