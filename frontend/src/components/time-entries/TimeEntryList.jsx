import { useEffect, useState, useRef, useCallback } from "react";
import { cn } from "../../lib/utils";
import { timeEntryService } from "../../services/timeEntryService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { formatDuration, formatDurationWithPref, normalizeTimeInput } from "../../utils/dateUtils";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { DollarSign, Play, Pause, MoreVertical, Calendar, ChevronRight, ChevronDown } from "lucide-react";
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
	const d = new Date(isoDay + "T00:00:00Z");
	return d.toLocaleDateString(undefined, { weekday: "long" });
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
	if (typeof tags === 'string') {
		try {
			const parsed = JSON.parse(tags);
			return Array.isArray(parsed) ? parsed : [];
		} catch {
			return [];
		}
	}
	return [];
}

// Helper: dynamic duration for active entries
function entryDurationSeconds(e) {
	if (e.status === "active" && e.startTime) {
		return Math.max(0, Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000) - (e.breakDuration || 0));
	}
	return e.duration ?? 0;
}


// --- Sub-Components ---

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
		<>
			{/* Desktop Layout */}
			<div className="hidden md:grid
  md:grid-cols-[minmax(0,1fr)_130px_110px_150px_80px_96px]
  xl:grid-cols-[minmax(220px,1fr)_160px_140px_200px_90px_110px]
  items-center gap-2 px-4 py-2.5
  border-b last:border-b-0 bg-white
  hover:bg-gray-50 transition-colors"
			>
				{/* Description */}
				<div className="min-w-0">
					<input
						className="w-full h-8 px-2 text-sm text-gray-800
			border border-transparent rounded bg-transparent
			hover:border-gray-300 focus:border-sky-400 focus:bg-white
			outline-none truncate"
						placeholder="Add description"
						value={descText}
						onChange={(ev) => setDescText(ev.target.value)}
					/>
				</div>

				{/* Project Selector */}
				<div className="flex items-center min-w-0">
					<ProjectSelector
						value={projId}
						onChange={(newPid) => {
							setProjId(newPid);
							onUpdate(e.id, { projectId: newPid }); // Optimistic
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { projectId: newPid }).catch(console.error);
						}}
					/>
				</div>

				{/* Tag Selector */}
				<div className="flex items-center min-w-0">
					<TagSelector
						value={tagsVals}
						workspaceId={DEFAULT_WORKSPACE_ID}
						onChange={(newTags) => {
							setTagsVals(newTags);
							onUpdate(e.id, { tags: newTags }); // Optimistic
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { tags: newTags }).catch(console.error);
						}}
					/>
				</div>

				{/* Time + Billable */}
				<div className="flex items-center gap-1.5 text-sm text-gray-600">
					<button
						className={`p-1 rounded transition-colors flex-shrink-0
			${billable
								? "bg-sky-600 text-white"
								: "text-gray-400 hover:bg-gray-100"}`}
						onClick={() => {
							const next = !billable;
							setBillable(next);
							onUpdate(e.id, { isBillable: next }); // Optimistic
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { isBillable: next }).catch(console.error);
						}}
						title={billable ? "Billable" : "Non-billable"}
					>
						<DollarSign className="h-4 w-4" />
					</button>

					<div className="flex items-center gap-1 font-mono">
						<input
							className="w-[56px] h-7 px-2 text-center text-sm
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
							className="w-[56px] h-7 px-2 text-center text-sm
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

					<div className="relative lg:hidden">
						<button
							className="p-1 hover:bg-gray-100 rounded pointer-events-none"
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

				{/* Duration */}
				<div className="font-mono text-sm text-gray-800 text-right tabular-nums">
					{formatDurationWithPref(liveSeconds, timeFormat)}
				</div>

				{/* Actions */}
				<div className="flex items-center justify-end gap-1 pr-1">
					{e.status === "active" ? (
						<button
							className="p-1 hover:bg-gray-100 rounded text-gray-600"
							title="Pause"
							onClick={() => onPause()}
						>
							<Pause className="h-4 w-4" />
						</button>
					) : (
						<button
							className="p-1 hover:bg-gray-100 rounded text-gray-600"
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

			{/* Mobile Layout */}
			<div className="md:hidden flex flex-col bg-white border border-gray-100 rounded-sm mb-2 shadow-sm">
				{/* Header Row: Description + Duration */}
				<div className="px-4 pt-3 flex items-center justify-between gap-4">
					<input
						className="flex-1 min-w-0 text-base font-semibold text-gray-800 border-none p-0 focus:ring-0 outline-none truncate bg-transparent"
						placeholder="Add description"
						value={descText}
						onChange={(ev) => setDescText(ev.target.value)}
					/>
					<span className="font-mono text-sm text-gray-700 whitespace-nowrap">
						{formatDurationWithPref(liveSeconds, timeFormat)}
					</span>
				</div>

				{/* Project Row */}
				<div className="px-4 mt-1">
					<ProjectSelector
						value={projId}
						onChange={(newPid) => {
							setProjId(newPid);
							onUpdate(e.id, { projectId: newPid });
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { projectId: newPid }).catch(console.error);
						}}
					/>
				</div>

				{/* Tags Row */}
				<div className="px-4 mt-2">
					<TagSelector
						value={tagsVals}
						workspaceId={DEFAULT_WORKSPACE_ID}
						onChange={(newTags) => {
							setTagsVals(newTags);
							onUpdate(e.id, { tags: newTags });
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { tags: newTags }).catch(console.error);
						}}
					/>
				</div>

				{/* Bottom Action Row */}
				<div className="mt-3 border-t border-gray-100 flex items-stretch h-10">
					{/* Billable */}
					<div
						className="px-4 flex items-center cursor-pointer hover:bg-gray-50 border-r border-dotted border-gray-200"
						onClick={() => {
							const next = !billable;
							setBillable(next);
							onUpdate(e.id, { isBillable: next });
							timeEntryService.update(DEFAULT_WORKSPACE_ID, e.id, { isBillable: next }).catch(console.error);
						}}
					>
						<DollarSign className={cn("h-5 w-5", billable ? "text-sky-600" : "text-gray-300")} />
					</div>

					{/* Time Range */}
					<div className="flex-1 flex items-center justify-center gap-1.5 px-2 border-r border-dotted border-gray-200">
						<div className="flex items-center gap-1 font-mono text-xs text-gray-600">
							<input
								className="w-14 text-center bg-transparent border-none p-0 focus:ring-0 outline-none"
								type="text"
								value={start}
								onChange={(ev) => setStart(ev.target.value)}
								onBlur={saveTimes}
								onKeyDown={handleTimeKeyDown("start")}
							/>
							<span>–</span>
							<input
								className="w-14 text-center bg-transparent border-none p-0 focus:ring-0 outline-none"
								type="text"
								value={end}
								onChange={(ev) => setEnd(ev.target.value)}
								onBlur={saveTimes}
								onKeyDown={handleTimeKeyDown("end")}
							/>
						</div>
					</div>

					{/* Calendar */}
					<div className="relative px-3 flex items-center border-r border-dotted border-gray-200">
						<Calendar className="h-4 w-4 text-gray-400" />
						<input
							type="date"
							className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
							value={date}
							onChange={(ev) => setDate(ev.target.value)}
							onBlur={saveTimes}
						/>
					</div>

					{/* Play/Pause */}
					<div className="px-4 flex items-center border-r border-dotted border-gray-200">
						{e.status === "active" ? (
							<button className="text-gray-400 p-1" onClick={() => onPause()}>
								<Pause className="h-5 w-5" />
							</button>
						) : (
							<button className="text-gray-400 p-1" onClick={() => onResume(e)}>
								<Play className="h-5 w-5 fill-current" />
							</button>
						)}
					</div>

					{/* More Menu */}
					<div className="px-3 flex items-center">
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
		</>
	);
}

function GroupRow({ day, groupKey, group, expanded, onToggle, timeFormat, onUpdate, onDelete, onSplit, onDuplicate, onResume, onPause, openMenuId, setOpenMenuId }) {
	const tagsList = (() => {
		const t = parseTags(group.tags);
		// Assuming tags are [{id, name}] in new backend, but might be strings in old
		if (t.length > 0 && typeof t[0] === 'object') return t.map(o => o.name).join(", ");
		return t.join(", ");
	})();

	const tagObjects = parseTags(group.tags);

	return (
		<div className="bg-white border border-gray-200 rounded-lg shadow-sm">
			{/* Desktop Layout */}
			<div className="hidden md:grid md:grid-cols-[auto_1fr_130px_110px_150px_80px_96px] xl:grid-cols-[auto_1fr_160px_140px_200px_90px_110px] items-center gap-2 px-4 py-3 hover:bg-gray-50 transition-colors">
				{/* Count Badge */}
				<button
					className="h-7 min-w-[2rem] px-2 rounded-md bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors"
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
				<div className="flex items-center min-w-0">
					{group.projectName && (
						<span className="inline-flex items-center gap-1.5 px-2 py-1 text-sm rounded border border-gray-200 bg-white max-w-full">
							<span className="w-2 h-2 rounded-full bg-cyan-500 flex-shrink-0"></span>
							<span className="text-cyan-700 font-medium truncate">{group.projectName}</span>
						</span>
					)}
				</div>

				{/* Tag Pill */}
				<div className="flex items-center justify-start min-w-0">
					{tagsList && (
						<span className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 truncate max-w-full" title={tagsList}>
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
						<span className="p-1.5 bg-sky-600 text-white rounded">
							<DollarSign className="h-4 w-4" />
						</span>
					)}
				</div>
			</div>

			{/* Mobile Layout */}
			<div
				className="md:hidden flex flex-col bg-white border border-gray-100 rounded-sm shadow-sm hover:bg-gray-50 cursor-pointer"
				onClick={() => onToggle(day + "|" + groupKey)}
			>
				<div className="flex items-start justify-between px-4 py-3">
					<div className="flex items-start gap-3 min-w-0">
						<div className="mt-1">
							{expanded ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
						</div>
						<div className="min-w-0">
							<div className="text-base font-semibold text-gray-800 truncate">
								{group.description || <span className="text-gray-400">(no description)</span>}
							</div>
							{group.projectName && (
								<div className="flex items-center gap-1.5 text-[13px] text-green-600 font-medium mt-0.5">
									<span className="w-2 h-2 rounded-full bg-green-500"></span>
									<span className="truncate">{group.projectName}</span>
								</div>
							)}
						</div>
					</div>
					<div className="flex flex-col items-end gap-1 flex-shrink-0">
						<div className="flex items-center gap-2">
							<span className="h-6 min-w-[1.5rem] px-1.5 flex items-center justify-center rounded bg-gray-100 text-gray-600 text-xs font-semibold">
								{group.count}
							</span>
							{group.isBillable && <DollarSign className="h-4 w-4 text-sky-600" />}
						</div>
						<span className="font-mono text-sm text-gray-700">
							{formatDurationWithPref(group.totalDuration, timeFormat)}
						</span>
					</div>
				</div>
			</div>

			{/* Expanded entries */}
			{expanded && (
				<div className="border-t border-gray-50 bg-[#f9fbfc] pl-4">
					<div className="border-l-2 border-gray-200">
						{group.entries.map((e) => (
							<Entry
								key={e.id}
								e={e}
								timeFormat={timeFormat}
								onUpdate={onUpdate}
								onDelete={onDelete}
								onSplit={onSplit}
								onDuplicate={onDuplicate}
								onResume={onResume}
								onPause={onPause}
								openMenuId={openMenuId}
								setOpenMenuId={setOpenMenuId}
							/>
						))}
					</div>
				</div>
			)}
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

	function buildGroups(rows) {
		const map = new Map();
		for (const e of rows) {
			const descKey = (e.description || "").trim().toLowerCase();
			const projKey = e.projectId || "";
			let tagsKey = "";
			const t = parseTags(e.tags);
			if (t.length > 0) {
				// Sort tags for consistent key, assuming tags have name or are strings
				const sortedTags = [...t].sort((a, b) => {
					const na = typeof a === 'object' ? a.name : a;
					const nb = typeof b === 'object' ? b.name : b;
					return na.localeCompare(nb);
				});
				tagsKey = JSON.stringify(sortedTags);
			}

			const key = JSON.stringify([descKey, projKey, tagsKey, !!e.isBillable]);
			if (!map.has(key)) {
				map.set(key, {
					key,
					description: e.description || "",
					projectId: e.projectId || null,
					projectName: e.projectName || "",
					tags: e.tags,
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

	// Group by week and day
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

	const sortedWeeks = Object.keys(groupedByWeek).sort((a, b) => b.localeCompare(a));

	return (
		<div className="space-y-4 pb-8">
			{sortedWeeks.map(weekKey => {
				const week = groupedByWeek[weekKey];
				const weekTotal = Object.values(week.days)
					.flat()
					.reduce((sum, e) => sum + entryDurationSeconds(e), 0);
				const sortedDays = Object.keys(week.days).sort((a, b) => b.localeCompare(a));

				return (
					<div key={weekKey} className="space-y-2">
						{/* Week Header */}
						<div className="flex items-center justify-between text-sm text-gray-700 px-2">
							<div className="font-semibold">{week.label}</div>
							<div className="text-gray-600">
								Week total: <span className="font-semibold text-gray-800">{formatDurationWithPref(weekTotal, timeFormat)}</span>
							</div>
						</div>

						{/* Days within week */}
						{sortedDays.map(dayKey => {
							const dayEntries = week.days[dayKey];
							const dayTotal = dayEntries.reduce((sum, e) => sum + entryDurationSeconds(e), 0);
							const groups = buildGroups(dayEntries);

							return (
								<div key={dayKey} className="space-y-1">
									<div className="flex items-center justify-between bg-gray-50 text-gray-700 border-y border-gray-200 px-4 py-2.5">
										<div className="flex items-center gap-2">
											<ChevronDown className="h-4 w-4 text-gray-400" />
											<div className="text-sm font-semibold">{dayLabel(dayKey)}</div>
										</div>
										<div className="text-xs font-medium text-gray-600">
											Total: {formatDurationWithPref(dayTotal, timeFormat)}
										</div>
									</div>

									<div className="space-y-2 px-2 pt-2">
										{groups.map((g) => (
											g.count > 1
												? <GroupRow
													key={g.key}
													day={dayKey}
													groupKey={g.key}
													group={g}
													expanded={expandedGroups.has(dayKey + "|" + g.key)}
													onToggle={toggleGroup}
													timeFormat={timeFormat} // Passing props
													onUpdate={handleEntryUpdate}
													onDelete={onDelete}
													onSplit={async (at) => {
														await timeEntryService.split(DEFAULT_WORKSPACE_ID, g.entries[0].id, { at });
														load();
													}}
													onDuplicate={async () => {
														await timeEntryService.copy(DEFAULT_WORKSPACE_ID, g.entries[0].id);
														load();
													}}
													onResume={onResume}
													onPause={onPause}
													openMenuId={openMenuId}
													setOpenMenuId={setOpenMenuId}
												/>
												: <Entry
													key={g.entries[0].id}
													e={g.entries[0]}
													timeFormat={timeFormat}
													onUpdate={handleEntryUpdate}
													onDelete={onDelete}
													onSplit={async (at) => {
														await timeEntryService.split(DEFAULT_WORKSPACE_ID, g.entries[0].id, { at });
														load();
													}}
													onDuplicate={async () => {
														await timeEntryService.copy(DEFAULT_WORKSPACE_ID, g.entries[0].id);
														load();
													}}
													onResume={onResume}
													onPause={onPause}
													openMenuId={openMenuId}
													setOpenMenuId={setOpenMenuId}
												/>
										))}
									</div>
								</div>
							);
						})}
					</div>
				);
			})}

			{showUndo && (
				<div className="fixed bottom-4 right-4 bg-emerald-600 text-white rounded-md shadow-lg px-4 py-3 flex items-center gap-3 z-50">
					<span className="text-sm">Entry deleted</span>
					<Button size="sm" variant="secondary" onClick={undoDelete}>Undo</Button>
				</div>
			)}
		</div>
	);
}