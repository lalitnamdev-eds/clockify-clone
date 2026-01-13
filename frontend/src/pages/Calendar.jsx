import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";
import { timeEntryService } from "../services/timeEntryService";
import { formatDurationWithPref, normalizeTimeInput } from "../utils/dateUtils";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import ProjectSelector from "../components/projects/ProjectSelector";
import TagSelector from "../components/tags/TagSelector";
import { Tag, DollarSign, MoreVertical } from "lucide-react";

function startOfWeek(date) {
	const d = new Date(date);
	const day = d.getDay(); // 0 (Sun) - 6 (Sat)
	const diff = (day === 0 ? -6 : 1) - day; // Monday as first day
	d.setDate(d.getDate() + diff);
	d.setHours(0, 0, 0, 0);
	return d;
}

function addDays(date, days) {
	const d = new Date(date);
	d.setDate(d.getDate() + days);
	return d;
}

function toYmd(date) {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

function localDayKey(iso) {
	const d = new Date(iso);
	return toYmd(d);
}

const MINUTE_HEIGHT = 1; // 1px per minute -> 1440px per day
const GRID_MINUTE_STEP = 15; // snap to 15-minute increments like Clockify

function minutesToTimeString(minutes) {
	const m = Math.max(0, Math.min(24 * 60 - 1, Math.round(minutes)));
	const hh = String(Math.floor(m / 60)).padStart(2, "0");
	const mm = String(m % 60).padStart(2, "0");
	return `${hh}:${mm}`;
}

function timeStringToMinutes(value) {
	if (!value) return 0;
	const norm = normalizeTimeInput(value);
	const [hh, mm] = norm.split(":").map((v) => parseInt(v, 10) || 0);
	return hh * 60 + mm;
}

function toLocalDateInput(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${y}-${m}-${day}`;
}

function toLocalTimeInput(iso) {
	if (!iso) return "";
	const d = new Date(iso);
	const hh = String(d.getHours()).padStart(2, "0");
	const mm = String(d.getMinutes()).padStart(2, "0");
	return `${hh}:${mm}`;
}

function parseTags(raw) {
	try {
		const t = raw ? JSON.parse(raw) : [];
		return Array.isArray(t) ? t : [];
	} catch {
		return [];
	}
}

function buildIsoFromDayAndMinutes(dayKey, minutes) {
	const hhmm = minutesToTimeString(minutes);
	const d = new Date(`${dayKey}T${hhmm}`);
	return d.toISOString();
}

function computeOverlapLayout(items) {
	if (!items || items.length === 0) return { items: [], columnCount: 1 };
	const sorted = [...items].sort((a, b) => {
		if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
		return a.endMinutes - b.endMinutes;
	});
	const active = [];
	let maxColumns = 0;
	for (const item of sorted) {
		for (let i = active.length - 1; i >= 0; i--) {
			if (active[i].endMinutes <= item.startMinutes) {
				active.splice(i, 1);
			}
		}
		const used = new Set(active.map((a) => a.column));
		let col = 0;
		while (used.has(col)) col++;
		item.column = col;
		active.push(item);
		if (col + 1 > maxColumns) maxColumns = col + 1;
	}
	return { items: sorted, columnCount: Math.max(1, maxColumns) };
}

function TimeEntryModal({ state, onClose, onSaved }) {
	const open = !!state;
	const isEdit = state?.mode === "edit";
	const [description, setDescription] = useState(state?.description || "");
	const [projectId, setProjectId] = useState(state?.projectId || null);
	const [date, setDate] = useState(state?.date || "");
	const [start, setStart] = useState(state?.start || "");
	const [end, setEnd] = useState(state?.end || "");
	const [tags, setTags] = useState(state?.tags || []);
	const [isBillable, setIsBillable] = useState(state?.isBillable ?? true);
	const [saving, setSaving] = useState(false);
	const [openMenu, setOpenMenu] = useState(false);

	useEffect(() => {
		if (!state) return;
		setDescription(state.description || "");
		setProjectId(state.projectId || null);
		setDate(state.date || "");
		setStart(state.start || "");
		setEnd(state.end || "");
		setTags(state.tags || []);
		setIsBillable(state.isBillable ?? true);
		setSaving(false);
	}, [state]);

	const durationSeconds = useMemo(() => {
		if (!date || !start || !end) return 0;
		const normStart = normalizeTimeInput(start);
		const normEnd = normalizeTimeInput(end);
		const s = new Date(`${date}T${normStart}`);
		const e = new Date(`${date}T${normEnd}`);
		if (!Number.isFinite(s.getTime()) || !Number.isFinite(e.getTime()) || e.getTime() <= s.getTime()) return 0;
		return Math.floor((e.getTime() - s.getTime()) / 1000);
	}, [date, start, end]);

	if (!open) return null;

	const handleSplit = async () => {
		if (!isEdit || !state?.id || !date || !start || !end) {
			setOpenMenu(false);
			return;
		}
		const normStart = normalizeTimeInput(start);
		const normEnd = normalizeTimeInput(end);
		const startDate = new Date(`${date}T${normStart}`);
		const endDate = new Date(`${date}T${normEnd}`);
		if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime())) {
			setOpenMenu(false);
			return;
		}
		const midTs = startDate.getTime() + Math.floor((endDate.getTime() - startDate.getTime()) / 2);
		const midIso = new Date(midTs).toISOString();
		setSaving(true);
		try {
			await timeEntryService.split(DEFAULT_WORKSPACE_ID, state.id, { at: midIso });
			onSaved?.();
			onClose();
		} catch (e) {
			console.error(e);
			alert("Failed to split time entry");
		} finally {
			setSaving(false);
			setOpenMenu(false);
		}
	};

	const handleDuplicate = async () => {
		if (!isEdit || !state?.id) {
			setOpenMenu(false);
			return;
		}
		setSaving(true);
		try {
			await timeEntryService.copy(DEFAULT_WORKSPACE_ID, state.id);
			onSaved?.();
			onClose();
		} catch (e) {
			console.error(e);
			alert("Failed to duplicate time entry");
		} finally {
			setSaving(false);
			setOpenMenu(false);
		}
	};

	const handleSave = async () => {
		if (!date) {
			alert("Please select a date");
			return;
		}
		const normStart = normalizeTimeInput(start);
		const normEnd = normalizeTimeInput(end);
		if (!normStart || !normEnd) {
			alert("Please provide both start and end time");
			return;
		}
		setStart(normStart);
		setEnd(normEnd);
		const startDate = new Date(`${date}T${normStart}`);
		const endDate = new Date(`${date}T${normEnd}`);
		if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime())) {
			alert("Invalid start or end time");
			return;
		}
		if (endDate.getTime() <= startDate.getTime()) {
			alert("End time must be after start time on the same day");
			return;
		}

		const payload = {
			description: description || "",
			projectId: projectId || null,
			isBillable,
			tags,
			startTime: startDate.toISOString(),
			endTime: endDate.toISOString(),
		};

		setSaving(true);
		try {
			if (isEdit && state.id) {
				await timeEntryService.update(DEFAULT_WORKSPACE_ID, state.id, payload);
			} else {
				await timeEntryService.create(DEFAULT_WORKSPACE_ID, payload);
			}
			window.dispatchEvent(new CustomEvent("timer-updated"));
			onSaved?.();
			onClose();
		} catch (e) {
			console.error(e);
			alert("Failed to save time entry");
		} finally {
			setSaving(false);
		}
	};

	const handleDelete = async () => {
		if (!isEdit || !state?.id) return;
		if (!window.confirm("Delete this time entry?")) return;
		setSaving(true);
		try {
			await timeEntryService.delete(DEFAULT_WORKSPACE_ID, state.id);
			window.dispatchEvent(new CustomEvent("timer-updated"));
			onSaved?.();
			onClose();
		} catch (e) {
			console.error(e);
			alert("Failed to delete time entry");
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
			<div className="w-full max-w-[95vw] sm:max-w-[460px] max-h-[95vh] sm:max-h-[90vh] bg-white rounded-lg shadow-xl flex flex-col">
				{/* Header */}
				<div className="flex items-center justify-between px-3 sm:px-5 py-2 sm:py-3 border-b bg-gray-50">
					<h2 className="text-xs sm:text-sm font-semibold text-gray-800">
						{isEdit ? "Edit time entry" : "Add time entry"}
					</h2>
					<button
						className="text-gray-400 hover:text-gray-600 text-xl sm:text-2xl leading-none w-6 h-6 flex items-center justify-center"
						onClick={onClose}
					>
						×
					</button>
				</div>

				{/* Content */}
				<div className="px-3 sm:px-5 py-3 sm:py-4 space-y-3 sm:space-y-4 overflow-y-auto">
					{/* Time & date */}
					<div>
						<div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2">Time and date</div>
						<div className="flex items-center gap-1 sm:gap-2 flex-wrap">
							{/* Duration */}
							<div className="h-8 sm:h-9 w-16 sm:w-20 flex items-center justify-center rounded bg-red-50 border border-red-200 text-[10px] sm:text-xs font-mono text-red-600">
								{formatDurationWithPref(durationSeconds, "hms")}
							</div>

							{/* Start */}
							<Input
								className="h-8 sm:h-9 w-14 sm:w-16 px-1 sm:px-2 text-[10px] sm:text-xs font-mono text-center border-gray-300"
								placeholder="10:25"
								value={start}
								onChange={(e) => setStart(e.target.value)}
							/>

							{/* End */}
							<Input
								className="h-8 sm:h-9 w-14 sm:w-16 px-1 sm:px-2 text-[10px] sm:text-xs font-mono text-center border-gray-300"
								placeholder="11:12"
								value={end}
								onChange={(e) => setEnd(e.target.value)}
							/>

							{/* Date icon button */}
							<div className="relative">
								<button className="h-8 sm:h-9 w-8 sm:w-9 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-50">
									<svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
									</svg>
								</button>
								<input
									type="date"
									className="absolute inset-0 opacity-0 cursor-pointer"
									value={date}
									onChange={(e) => setDate(e.target.value)}
								/>
							</div>

							{/* Date Display */}
							<div className="text-[10px] sm:text-xs text-gray-600">
								{date ? new Date(date + 'T00:00').toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : ''}
							</div>
						</div>
					</div>

					{/* Description */}
					<div>
						<div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2">Description</div>
						<textarea
							className="w-full h-14 sm:h-16 px-2 sm:px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded resize-none focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
							placeholder="What are you working on?"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
						/>
					</div>

					{/* Project */}
					<div>
						<div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2">Project</div>
						<ProjectSelector value={projectId} onChange={setProjectId} />
					</div>

					{/* Tags */}
					<div>
						<div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2">Tags</div>
						<TagSelector value={tags} onChange={setTags} />
					</div>

					{/* Billable */}
					<div className="flex items-center justify-between">
						<div className="text-[10px] sm:text-[11px] font-medium text-gray-500">Billable</div>
						<button
							type="button"
							className={`relative inline-flex h-5 w-9 sm:w-10 items-center rounded-full transition-colors ${isBillable ? "bg-sky-500" : "bg-gray-300"
								}`}
							onClick={() => setIsBillable((v) => !v)}
						>
							<span
								className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${isBillable ? "translate-x-4 sm:translate-x-5" : "translate-x-0.5"
									}`}
							/>
						</button>
					</div>
				</div>


				{/* Footer */}
				<div className="relative flex items-center justify-between px-3 sm:px-5 py-2 sm:py-3 border-t bg-gray-50">
					{/* Kebab menu (only in edit mode) */}
					{isEdit ? (
						<div className="relative">
							<button
								type="button"
								className="p-1 sm:p-1.5 rounded hover:bg-gray-200 text-gray-600"
								onClick={() => setOpenMenu((v) => !v)}
								title="More actions"
							>
								<MoreVertical className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
							</button>
							{openMenu && (
								<div className="absolute bottom-full mb-2 left-0 w-32 sm:w-36 rounded-md border border-gray-200 bg-white shadow-lg text-xs sm:text-sm text-gray-700 overflow-hidden z-50">
									<button
										type="button"
										className="w-full text-left px-3 sm:px-4 py-1.5 sm:py-2 hover:bg-gray-50 transition-colors"
										onClick={handleSplit}
										disabled={saving}
									>
										Split
									</button>
									<button
										type="button"
										className="w-full text-left px-3 sm:px-4 py-1.5 sm:py-2 hover:bg-gray-50 transition-colors"
										onClick={handleDuplicate}
										disabled={saving}
									>
										Duplicate
									</button>
									<button
										type="button"
										className="w-full text-left px-3 sm:px-4 py-1.5 sm:py-2 text-red-600 hover:bg-red-50 transition-colors border-t"
										onClick={async () => {
											setOpenMenu(false);
											await handleDelete();
										}}
										disabled={saving}
									>
										Delete
									</button>
								</div>
							)}
						</div>
					) : (
						<div />
					)}

					<div className="flex gap-1.5 sm:gap-2">
						<button
							className="px-3 sm:px-4 py-1.5 text-xs sm:text-sm text-gray-700 hover:bg-gray-200 rounded transition-colors"
							onClick={onClose}
						>
							Cancel
						</button>
						<button
							className="px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-white bg-sky-500 hover:bg-sky-600 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
							onClick={handleSave}
							disabled={saving}
						>
							{saving ? "Saving..." : "SAVE"}
						</button>
					</div>
				</div>
			</div>
		</div>

	);
}

export default function CalendarPage() {
	const [view, setView] = useState(() =>
		typeof window !== "undefined" && window.innerWidth < 768 ? "day" : "week"
	); // "week" | "day"
	const [anchorDate, setAnchorDate] = useState(() => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		return d;
	});
	const [entries, setEntries] = useState([]);
	const [loading, setLoading] = useState(false);
	const [tick, setTick] = useState(0); // for active duration updates
	const [reloadSeq, setReloadSeq] = useState(0);
	const cacheRef = useRef(new Map());
	const [modalState, setModalState] = useState(null);
	const [dragState, setDragState] = useState(null);
	const [zoom, setZoom] = useState(1);

	// Calculated values
	const scaledMinuteHeight = MINUTE_HEIGHT * zoom;
	const zoomIn = () => setZoom((z) => Math.min(z + 0.25, 2));
	const zoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5));

	// Re-tick every 60s for active blocks
	useEffect(() => {
		const id = setInterval(() => setTick((v) => v + 1), 60000);
		return () => clearInterval(id);
	}, []);

	// Refresh calendar when global timer updates (start/stop/pause/resume)
	useEffect(() => {
		function onTimerUpdated() {
			cacheRef.current.clear();
			setReloadSeq((v) => v + 1);
		}
		window.addEventListener("timer-updated", onTimerUpdated);
		return () => window.removeEventListener("timer-updated", onTimerUpdated);
	}, []);

	const { days, rangeStart, rangeEnd } = useMemo(() => {
		if (view === "day") {
			const start = new Date(anchorDate);
			const end = new Date(anchorDate);
			return {
				rangeStart: start,
				rangeEnd: end,
				days: [start]
			};
		}
		const start = startOfWeek(anchorDate);
		const end = addDays(start, 6);
		const ds = [];
		for (let i = 0; i < 7; i++) ds.push(addDays(start, i));
		return { rangeStart: start, rangeEnd: end, days: ds };
	}, [view, anchorDate]);

	useEffect(() => {
		let cancelled = false;
		const load = async () => {
			try {
				setLoading(true);
				const start = toYmd(rangeStart);
				const end = toYmd(rangeEnd);
				const key = `${start}|${end}`;
				const cached = cacheRef.current.get(key);
				if (cached) {
					if (!cancelled) setEntries(cached);
					return;
				}
				const res = await timeEntryService.listCalendar(DEFAULT_WORKSPACE_ID, start, end);
				const data = res?.timeEntries || [];
				if (!cancelled) {
					setEntries(data);
					cacheRef.current.set(key, data);
				}
			} catch {
				// ignore for now
			} finally {
				if (!cancelled) setLoading(false);
			}
		};
		load();
		return () => {
			cancelled = true;
		};
	}, [rangeStart, rangeEnd, reloadSeq]);

	// Group entries by local day
	const entriesByDay = useMemo(() => {
		const map = new Map();
		for (const e of entries) {
			const key = localDayKey(e.startTime);
			if (!map.has(key)) map.set(key, []);
			map.get(key).push(e);
		}
		return map;
	}, [entries, tick]);

	const totalSecondsForDay = (dayKey) => {
		const list = entriesByDay.get(dayKey) || [];
		let total = 0;
		const now = Date.now();
		for (const e of list) {
			if (e.status === "active" && e.startTime) {
				const start = new Date(e.startTime).getTime();
				if (!Number.isFinite(start)) continue;
				total += Math.max(0, Math.floor((now - start) / 1000));
			} else if (e.duration) {
				total += e.duration || 0;
			}
		}
		return total;
	};

	const weekTotalSeconds = useMemo(() => {
		let total = 0;
		for (const d of days) {
			total += totalSecondsForDay(toYmd(d));
		}
		return total;
	}, [days, entriesByDay, tick]);

	const openCreateModal = (dayKey, startMinutes, endMinutes) => {
		const startStr = minutesToTimeString(startMinutes);
		const endStr = minutesToTimeString(endMinutes);
		setModalState({
			mode: "create",
			id: null,
			date: dayKey,
			start: startStr,
			end: endStr,
			description: "",
			projectId: null,
			tags: [],
			isBillable: true,
		});
	};

	const openEditModal = (entry, dayKeyOverride = null) => {
		if (!entry) return;
		const dateStr = dayKeyOverride || toLocalDateInput(entry.startTime);
		setModalState({
			mode: "edit",
			id: entry.id,
			date: dateStr,
			start: toLocalTimeInput(entry.startTime),
			end: entry.endTime ? toLocalTimeInput(entry.endTime) : "",
			description: entry.description || "",
			projectId: entry.projectId || null,
			tags: parseTags(entry.tags),
			isBillable: !!entry.isBillable,
		});
	};

	const onModalSaved = () => {
		cacheRef.current.clear();
		setReloadSeq((v) => v + 1);
	};

	const clampMinutes = (m) => Math.max(0, Math.min(24 * 60, m));
	const snapMinutes = (m) => {
		return GRID_MINUTE_STEP * Math.round(m / GRID_MINUTE_STEP);
	};

	const handleColumnMouseDown = (ev, dayKey) => {
		if (ev.button !== 0) return;
		// Ignore clicks starting from an existing entry
		if (ev.target.closest("[data-entry-id]")) return;
		const rect = ev.currentTarget.getBoundingClientRect();
		const offsetY = ev.clientY - rect.top;
		const rawMinutes = offsetY / scaledMinuteHeight;
		const startMinutes = clampMinutes(snapMinutes(rawMinutes));
		const defaultEnd = clampMinutes(startMinutes + 60);
		setDragState({
			type: "create",
			dayKey,
			columnTop: rect.top,
			anchorMinutes: startMinutes,
			currentMinutes: defaultEnd,
		});
	};

	const handleEntryMouseDown = (ev, entry, dayKey, startMinutes, endMinutes, mode) => {
		if (ev.button !== 0) return;
		// Don't drag active timers – they are controlled by the timer
		if (entry.status === "active") return;
		ev.preventDefault();
		ev.stopPropagation();
		setDragState({
			type: mode,
			entryId: entry.id,
			dayKey,
			baseStartMinutes: startMinutes,
			baseEndMinutes: endMinutes,
			startMinutes,
			endMinutes,
			initialClientY: ev.clientY,
		});
	};

	useEffect(() => {
		if (!dragState) return;

		const onMove = (ev) => {
			if (!dragState) return;
			if (dragState.type === "create") {
				const rawMinutes = (ev.clientY - dragState.columnTop) / scaledMinuteHeight;
				const snapped = clampMinutes(snapMinutes(rawMinutes));
				setDragState((prev) =>
					!prev
						? prev
						: {
							...prev,
							currentMinutes: snapped,
						}
				);
				return;
			}

			const deltaPx = ev.clientY - dragState.initialClientY;
			const deltaMinutes = snapMinutes(deltaPx / scaledMinuteHeight);

			setDragState((prev) => {
				if (!prev || prev.type === "create") return prev;
				let start = prev.baseStartMinutes;
				let end = prev.baseEndMinutes;
				if (prev.type === "move") {
					start = start + deltaMinutes;
					end = end + deltaMinutes;
				} else if (prev.type === "resize-top") {
					start = start + deltaMinutes;
				} else if (prev.type === "resize-bottom") {
					end = end + deltaMinutes;
				}
				start = clampMinutes(start);
				end = clampMinutes(end);
				if (end - start < GRID_MINUTE_STEP) {
					if (prev.type === "resize-top") {
						start = end - GRID_MINUTE_STEP;
					} else if (prev.type === "resize-bottom") {
						end = start + GRID_MINUTE_STEP;
					} else {
						end = start + GRID_MINUTE_STEP;
					}
				}
				return {
					...prev,
					startMinutes: start,
					endMinutes: end,
				};
			});
		};

		const updateEntryTimeFromMinutes = async (final) => {
			const { entryId, dayKey, startMinutes, endMinutes } = final;
			const startIso = buildIsoFromDayAndMinutes(dayKey, startMinutes);
			const endIso = buildIsoFromDayAndMinutes(dayKey, endMinutes);
			const original = entries.find((e) => e.id === entryId);
			if (!original) return;
			// Optimistic update
			setEntries((prev) =>
				prev.map((e) => (e.id === entryId ? { ...e, startTime: startIso, endTime: endIso } : e))
			);
			try {
				await timeEntryService.update(DEFAULT_WORKSPACE_ID, entryId, {
					startTime: startIso,
					endTime: endIso,
				});
				window.dispatchEvent(new CustomEvent("timer-updated"));
				cacheRef.current.clear();
				setReloadSeq((v) => v + 1);
			} catch (e) {
				console.error(e);
				// Roll back on failure
				setEntries((prev) =>
					prev.map((e) =>
						e.id === entryId ? { ...e, startTime: original.startTime, endTime: original.endTime } : e
					)
				);
			}
		};

		const onUp = async () => {
			if (!dragState) return;
			const final = dragState;
			setDragState(null);
			if (final.type === "create") {
				const startMinutes = Math.min(final.anchorMinutes, final.currentMinutes);
				let endMinutes = Math.max(final.anchorMinutes, final.currentMinutes);
				if (Math.abs(endMinutes - startMinutes) < GRID_MINUTE_STEP) {
					endMinutes = clampMinutes(startMinutes + 60);
				}
				openCreateModal(final.dayKey, startMinutes, endMinutes);
			} else {
				await updateEntryTimeFromMinutes(final);
			}
		};

		window.addEventListener("mousemove", onMove);
		window.addEventListener("mouseup", onUp);
		return () => {
			window.removeEventListener("mousemove", onMove);
			window.removeEventListener("mouseup", onUp);
		};
	}, [dragState, entries, scaledMinuteHeight]);

	const handlePrev = () => {
		setAnchorDate((d) => (view === "day" ? addDays(d, -1) : addDays(d, -7)));
	};
	const handleNext = () => {
		setAnchorDate((d) => (view === "day" ? addDays(d, 1) : addDays(d, 7)));
	};
	const handleToday = () => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		setAnchorDate(d);
	};

	// Get current time for red line indicator
	const now = new Date();
	const currentMinutesFromMidnight = now.getHours() * 60 + now.getMinutes();
	const todayKey = toYmd(now);

	return (
		<div className="flex flex-col h-full bg-white overflow-hidden">
			{/* Top toolbar matching Clockify */}
			<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-2 sm:px-4 py-2 border-b bg-white gap-2 sm:gap-0 flex-shrink-0">
				{/* Left: Calendar label + zoom + Week/Day toggle */}
				<div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
					<span className="text-[10px] sm:text-[11px] font-semibold text-gray-600 uppercase tracking-wide hidden sm:inline">CALENDAR</span>

					{/* Zoom controls */}
					<div className="flex items-center gap-1">
						<button
							className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center border rounded hover:bg-gray-50 text-gray-600 text-sm"
							onClick={zoomOut}
							title="Zoom out"
						>
							−
						</button>
						<button
							className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center border rounded hover:bg-gray-50 text-gray-600 text-sm"
							onClick={zoomIn}
							title="Zoom in"
						>
							+
						</button>
					</div>

					{/* Week/Day toggle */}
					<div className="inline-flex rounded border overflow-hidden">
						<button
							className={`px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-medium transition-colors ${view === "week"
									? "bg-sky-500 text-white"
									: "bg-white text-gray-700 hover:bg-gray-50"
								}`}
							onClick={() => setView("week")}
						>
							Week
						</button>
						<button
							className={`px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-medium transition-colors border-l ${view === "day"
									? "bg-sky-500 text-white"
									: "bg-white text-gray-700 hover:bg-gray-50"
								}`}
							onClick={() => setView("day")}
						>
							Day
						</button>
					</div>

					{/* Date navigation - mobile position */}
					<div className="flex items-center gap-1 sm:hidden ml-auto">
						<button
							className="px-2 py-1 text-xs font-medium border rounded hover:bg-gray-50 text-gray-700"
							onClick={handlePrev}
						>
							&lt;
						</button>
						<button
							className="px-2 py-1 text-xs font-medium border rounded hover:bg-gray-50 text-gray-700"
							onClick={handleToday}
						>
							Today
						</button>
						<button
							className="px-2 py-1 text-xs font-medium border rounded hover:bg-gray-50 text-gray-700"
							onClick={handleNext}
						>
							&gt;
						</button>
					</div>
				</div>

				{/* Right: Settings + Teammates + Date navigation - desktop */}
				<div className="hidden sm:flex items-center gap-2 sm:gap-3">
					{/* Settings icon */}
					<button className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-600">
						<svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
						</svg>
					</button>

					{/* Teammates dropdown placeholder */}
					<button className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700">
						Teammates
					</button>

					{/* Date navigation */}
					<div className="flex items-center gap-1 sm:gap-2">
						<button
							className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700"
							onClick={handlePrev}
						>
							&lt;
						</button>
						<button
							className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700"
							onClick={handleToday}
						>
							This week
						</button>
						<button
							className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700"
							onClick={handleNext}
						>
							&gt;
						</button>
					</div>
				</div>
			</div>

			{/* Calendar content area - takes remaining height */}
			<div className="flex-1 min-h-0 flex flex-col overflow-hidden border-t bg-white">
				{/* Header row: day names + totals - Clockify style */}
				<div className="flex bg-white border-b text-xs shadow-sm flex-shrink-0">
					<div className="w-12 sm:w-14 md:w-16 border-r bg-white flex-shrink-0" />
					{days.map((d) => {
						const key = toYmd(d);
						const dayName = d.toLocaleDateString(undefined, { weekday: "short" });
						const monthDay = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
						const isToday = key === todayKey;
						return (
							<div key={key} className="flex-1 min-w-[100px] sm:min-w-[120px] md:min-w-[140px] border-r px-3 py-2.5 bg-white">
								<div className="flex flex-col gap-1">
									<div className={`text-xs font-medium ${isToday ? "text-sky-600" : "text-gray-700"}`}>
										{dayName}, {monthDay}
									</div>
									<div className="text-xs text-gray-500 font-normal">
										{formatDurationWithPref(totalSecondsForDay(key), "hms")}
									</div>
								</div>
							</div>
						);
					})}
				</div>

				{/* Body: hours grid + entries */}
				<div className="flex-1 overflow-y-auto">
					<div className="flex text-[11px] min-h-full">
						{/* Time labels */}
						<div className="w-12 sm:w-14 md:w-16 border-r relative bg-white flex-shrink-0">
							{Array.from({ length: 24 }).map((_, hour) => (
								<div
									key={hour}
									className="absolute left-0 right-0 text-right pr-2"
									style={{ top: (hour * 60 * scaledMinuteHeight) - 6 }}
								>
									<span className="text-[10px] text-gray-400 font-normal">
										{String(hour).padStart(2, "0")}:00
									</span>
								</div>
							))}
							<div style={{ height: 24 * 60 * scaledMinuteHeight }} />
						</div>

						{/* Day columns */}
						{days.map((d) => {
							const dayKey = toYmd(d);
							const list = entriesByDay.get(dayKey) || [];
							const dayDrag =
								dragState && dragState.type === "create" && dragState.dayKey === dayKey ? dragState : null;

							// Build per-day items including any in-progress drag adjustments
							const itemsForLayout = [];
							for (const e of list) {
								const start = new Date(e.startTime);
								let end = e.endTime ? new Date(e.endTime) : null;
								const now = new Date();
								if (e.status === "active" && (!end || isNaN(end.getTime()))) {
									end = now;
								}
								if (!end || isNaN(start.getTime()) || isNaN(end.getTime())) continue;
								let minutesFromMidnight = start.getHours() * 60 + start.getMinutes();
								let durationMinutes = Math.max(0, (end.getTime() - start.getTime()) / 60000);

								// Clamp within day (same-day forward rule)
								if (minutesFromMidnight < 0) minutesFromMidnight = 0;
								if (minutesFromMidnight > 24 * 60) continue;
								if (minutesFromMidnight + durationMinutes > 24 * 60) {
									durationMinutes = 24 * 60 - minutesFromMidnight;
								}

								let startMinutes = minutesFromMidnight;
								let endMinutes = minutesFromMidnight + durationMinutes;

								// Apply in-progress drag overrides
								if (dragState && dragState.entryId === e.id && dragState.dayKey === dayKey) {
									startMinutes = dragState.startMinutes;
									endMinutes = dragState.endMinutes;
								}

								const liveDurationSeconds =
									e.status === "active"
										? Math.max(0, Math.floor((Date.now() - start.getTime()) / 1000))
										: e.duration || 0;

								itemsForLayout.push({
									entry: e,
									projectColor: e.projectColor,
									startMinutes,
									endMinutes,
									liveDurationSeconds,
								});
							}

							const { items: laidOutItems, columnCount } = computeOverlapLayout(itemsForLayout);
							const columnWidthPct = 100 / columnCount;

							const isToday = dayKey === todayKey;

							return (
								<div
									key={dayKey}
									className="flex-1 min-w-[100px] sm:min-w-[120px] md:min-w-[140px] border-r relative cursor-default bg-white"
									onMouseDown={(ev) => handleColumnMouseDown(ev, dayKey)}
								>
									{/* Hour lines */}
									{Array.from({ length: 24 }).map((_, hour) => (
										<div
											key={hour}
											className="absolute left-0 right-0 border-t border-gray-100"
											style={{ top: (hour * 60 * scaledMinuteHeight) }}
										/>
									))}
									<div style={{ height: 24 * 60 * scaledMinuteHeight }} />

									{/* Current time indicator (red line) */}
									{isToday && (
										<div
											className="absolute left-0 right-0 h-[2px] bg-red-500 z-20 pointer-events-none"
											style={{ top: (currentMinutesFromMidnight * scaledMinuteHeight) }}
										>
											<div className="absolute left-0 w-2 h-2 bg-red-500 rounded-full -translate-y-[3px]" />
										</div>
									)}

									{/* Entries for this day with overlap layout */}
									{laidOutItems.map((item) => {
										const e = item.entry;
										const top = (item.startMinutes * scaledMinuteHeight);
										const height = Math.max(
											(item.endMinutes - item.startMinutes) * scaledMinuteHeight,
											32
										);
										const leftPct = columnWidthPct * item.column;
										const widthPct = columnWidthPct;
										const color = item.projectColor || "#22c55e";
										const tags = parseTags(e.tags);
										const hasTags = tags.length > 0;
										const hasBillable = !!e.isBillable;
										const isActive = e.status === "active";
										const isTiny = height < 40;
										return (
											<div
												key={e.id}
												data-entry-id={e.id}
												className="group absolute rounded border border-gray-300 bg-[#faf8f5] px-1 sm:px-1.5 py-0.5 sm:py-1 overflow-hidden text-[10px] sm:text-[11px] hover:border-gray-400 hover:shadow-md cursor-pointer transition-shadow"
												style={{
													top,
													height,
													left: `calc(${leftPct}% + 1px)`,
													width: `calc(${widthPct}% - 2px)`,
													borderBottom: isActive ? "2px solid #ef4444" : undefined,
												}}
												title={`${e.description || "(no description)"} - ${e.projectName || "No project"}`}
												onClick={(ev) => {
													ev.stopPropagation();
													openEditModal(e, dayKey);
												}}
												onMouseDown={(ev) =>
													handleEntryMouseDown(
														ev,
														e,
														dayKey,
														item.startMinutes,
														item.endMinutes,
														"move"
													)
												}
											>
												{/* Resize handles */}
												<div
													className="absolute inset-x-0 top-0 h-1 cursor-n-resize group-hover:bg-gray-300/50"
													onMouseDown={(ev) =>
														handleEntryMouseDown(
															ev,
															e,
															dayKey,
															item.startMinutes,
															item.endMinutes,
															"resize-top"
														)
													}
												/>
												<div
													className="absolute inset-x-0 bottom-0 h-1 cursor-s-resize group-hover:bg-gray-300/50"
													onMouseDown={(ev) =>
														handleEntryMouseDown(
															ev,
															e,
															dayKey,
															item.startMinutes,
															item.endMinutes,
															"resize-bottom"
														)
													}
												/>

												{/* Content - different layouts for tiny vs normal entries */}
												{isTiny ? (
													<div className="flex items-center justify-between gap-1 h-full">
														<div className="text-[9px] sm:text-[10px] font-semibold text-gray-900 truncate flex-1">
															{e.description || e.projectName || "(no description)"}
														</div>
														<div className="text-[8px] sm:text-[9px] text-gray-600 font-mono tabular-nums whitespace-nowrap">
															{formatDurationWithPref(item.liveDurationSeconds, "hms")}
														</div>
													</div>
												) : (
													<div className="flex flex-col gap-0.5 h-full">
														{/* Description - bold at top */}
														<div className="text-[10px] sm:text-[11px] font-semibold text-gray-900 truncate leading-tight">
															{e.description || "(no description)"}
														</div>

														{/* Project name in green */}
														{e.projectName ? (
															<div className="text-[9px] sm:text-[10px] text-emerald-700 truncate leading-tight">
																EDS | Clockify Clone - {e.projectName}
															</div>
														) : (
															<div className="text-[9px] sm:text-[10px] text-gray-400 truncate leading-tight">
																(Without project)
															</div>
														)}

														{/* Icons row + duration */}
														<div className="flex items-center justify-between gap-1 mt-auto pt-0.5">
															<div className="flex items-center gap-0.5 sm:gap-1">
																{hasTags && (
																	<Tag className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-gray-500" />
																)}
																{hasBillable && (
																	<DollarSign className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-gray-500" />
																)}
															</div>
															<div className="text-[9px] sm:text-[10px] text-gray-600 font-mono tabular-nums whitespace-nowrap">
																{formatDurationWithPref(item.liveDurationSeconds, "hms")}
															</div>
														</div>
													</div>
												)}
											</div>
										);
									})}

									{/* Temporary block while creating via drag */}
									{dayDrag && (() => {
										const startMinutes = Math.min(
											dayDrag.anchorMinutes,
											dayDrag.currentMinutes
										);
										const endMinutes = Math.max(
											dayDrag.anchorMinutes,
											dayDrag.currentMinutes
										);
										const top = (startMinutes * scaledMinuteHeight);
										const height = Math.max((endMinutes - startMinutes) * scaledMinuteHeight, 32);
										return (
											<div
												className="absolute left-1 right-1 sm:left-2 sm:right-2 rounded border-2 border-dashed border-sky-400 bg-sky-100/50 pointer-events-none"
												style={{ top, height }}
											/>
										);
									})()}
								</div>
							);
						})}
					</div>
				</div>
			</div>

			{loading && (
				<div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
					<div className="px-3 py-1 text-xs rounded bg-white shadow border text-muted-foreground">
						Loading calendar…
					</div>
				</div>
			)}

			<TimeEntryModal state={modalState} onClose={() => setModalState(null)} onSaved={onModalSaved} />
		</div>
	);
}