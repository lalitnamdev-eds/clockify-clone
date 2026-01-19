import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";
import { timeEntryService } from "../services/timeEntryService";
import { formatDurationWithPref } from "../utils/dateUtils";
import { Tag, DollarSign } from "lucide-react";
import TimeEntryModal from "../components/time-entries/TimeEntryModal";

function startOfWeek(date) {
	const d = new Date(date);
	const day = d.getDay();
	const diff = (day === 0 ? -6 : 1) - day;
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

const MINUTE_HEIGHT = 1;
const GRID_MINUTE_STEP = 15;
const DRAG_THRESHOLD = 5;

function minutesToTimeString(minutes) {
	const m = Math.max(0, Math.min(24 * 60 - 1, Math.round(minutes)));
	const hh = String(Math.floor(m / 60)).padStart(2, "0");
	const mm = String(m % 60).padStart(2, "0");
	return `${hh}:${mm}`;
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

function parseTags(tags) {
	if (Array.isArray(tags)) return tags;
	return [];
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



export default function CalendarPage() {
	const [view, setView] = useState(() =>
		typeof window !== "undefined" && window.innerWidth < 768 ? "day" : "week"
	);
	const [anchorDate, setAnchorDate] = useState(() => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		return d;
	});
	const [entries, setEntries] = useState([]);
	const [loading, setLoading] = useState(false);
	const [tick, setTick] = useState(0);
	const [reloadSeq, setReloadSeq] = useState(0);
	const cacheRef = useRef(new Map());
	const [modalState, setModalState] = useState(null);
	const [dragState, setDragState] = useState(null);
	const [zoom, setZoom] = useState(1);

	const scaledMinuteHeight = MINUTE_HEIGHT * zoom;
	const zoomIn = () => setZoom((z) => Math.min(z + 0.25, 2));
	const zoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5));

	useEffect(() => {
		if (dragState) {
			let cursor = 'default';
			if (dragState.type === 'create') cursor = 'crosshair';
			else if (dragState.type === 'move') cursor = 'grabbing';
			else if (dragState.type === 'resize-top') cursor = 'n-resize';
			else if (dragState.type === 'resize-bottom') cursor = 's-resize';

			document.body.style.cursor = cursor;
			document.body.style.userSelect = 'none';
		} else {
			document.body.style.cursor = '';
			document.body.style.userSelect = '';
		}

		return () => {
			document.body.style.cursor = '';
			document.body.style.userSelect = '';
		};
	}, [dragState]);

	useEffect(() => {
		const id = setInterval(() => setTick((v) => v + 1), 60000);
		return () => clearInterval(id);
	}, []);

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
			} finally {
				if (!cancelled) setLoading(false);
			}
		};
		load();
		return () => {
			cancelled = true;
		};
	}, [rangeStart, rangeEnd, reloadSeq]);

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
		if (ev.target.closest("[data-entry-id]")) return;

		const rect = ev.currentTarget.getBoundingClientRect();
		const offsetY = ev.clientY - rect.top;
		const rawMinutes = offsetY / scaledMinuteHeight;
		const startMinutes = clampMinutes(snapMinutes(rawMinutes));

		setDragState({
			type: "pending-create",
			dayKey,
			columnTop: rect.top,
			startMinutes,
			startX: ev.clientX,
			startY: ev.clientY,
			hasMoved: false,
		});
	};

	const handleEntryMouseDown = (ev, entry, dayKey, startMinutes, endMinutes, mode) => {
		if (ev.button !== 0) return;
		if (entry.status === "active") return;
		ev.preventDefault();
		ev.stopPropagation();

		setDragState({
			type: mode === 'move' ? 'pending-move' : mode,
			entryId: entry.id,
			originalDayKey: dayKey,
			currentDayKey: dayKey,
			baseStartMinutes: startMinutes,
			baseEndMinutes: endMinutes,
			startMinutes,
			endMinutes,
			initialClientY: ev.clientY,
			startX: ev.clientX,
			startY: ev.clientY,
			hasMoved: false,
		});
	};

	useEffect(() => {
		if (!dragState) return;

		const onMove = (ev) => {
			if (!dragState) return;

			const distanceMoved = Math.abs(ev.clientX - dragState.startX) + Math.abs(ev.clientY - dragState.startY);

			if (dragState.type === "pending-create" || dragState.type === "pending-move") {
				if (distanceMoved < DRAG_THRESHOLD) return;

				if (dragState.type === "pending-create") {
					const defaultEnd = clampMinutes(dragState.startMinutes + 60);
					setDragState(prev => ({
						...prev,
						type: "create",
						anchorMinutes: prev.startMinutes,
						currentMinutes: defaultEnd,
						hasMoved: true,
					}));
				} else {
					setDragState(prev => ({
						...prev,
						type: "move",
						hasMoved: true,
					}));
				}
				return;
			}

			if (dragState.type === "create") {
				const rawMinutes = (ev.clientY - dragState.columnTop) / scaledMinuteHeight;
				const snapped = clampMinutes(snapMinutes(rawMinutes));
				setDragState((prev) => (!prev ? prev : { ...prev, currentMinutes: snapped }));
				return;
			}

			const deltaPx = ev.clientY - dragState.initialClientY;
			const deltaMinutes = snapMinutes(deltaPx / scaledMinuteHeight);

			let newDayKey = dragState.currentDayKey;
			if (dragState.type === 'move') {
				const elements = document.elementsFromPoint(ev.clientX, ev.clientY);
				const dayCol = elements.find(el => el.hasAttribute('data-day-key'));
				if (dayCol) {
					newDayKey = dayCol.getAttribute('data-day-key');
				}
			}

			setDragState((prev) => {
				if (!prev || prev.type === "create" || prev.type === "pending-create" || prev.type === "pending-move") return prev;

				let start = prev.baseStartMinutes;
				let end = prev.baseEndMinutes;

				if (prev.type === "move") {
					start += deltaMinutes;
					end += deltaMinutes;
					const duration = prev.baseEndMinutes - prev.baseStartMinutes;
					if (start < 0) { start = 0; end = duration; }
					if (end > 24 * 60) { end = 24 * 60; start = end - duration; }
				} else if (prev.type === "resize-top") {
					start += deltaMinutes;
					start = clampMinutes(start);
					if (end - start < GRID_MINUTE_STEP) start = end - GRID_MINUTE_STEP;
				} else if (prev.type === "resize-bottom") {
					end += deltaMinutes;
					end = clampMinutes(end);
					if (end - start < GRID_MINUTE_STEP) end = start + GRID_MINUTE_STEP;
				}

				return {
					...prev,
					currentDayKey: newDayKey,
					startMinutes: start,
					endMinutes: end,
				};
			});
		};

		const updateEntryTimeFromState = async (final) => {
			const { entryId, currentDayKey, startMinutes, endMinutes } = final;
			const startIso = buildIsoFromDayAndMinutes(currentDayKey, startMinutes);
			const endIso = buildIsoFromDayAndMinutes(currentDayKey, endMinutes);
			const original = entries.find((e) => e.id === entryId);
			if (!original) return;

			setEntries((prev) =>
				prev.map((e) => (e.id === entryId ? {
					...e,
					startTime: startIso,
					endTime: endIso,
				} : e))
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
				setEntries((prev) =>
					prev.map((e) =>
						e.id === entryId ? { ...e, startTime: original.startTime, endTime: original.endTime } : e
					)
				);
				alert("Failed to update entry");
			}
		};

		const onUp = async () => {
			if (!dragState) return;
			const final = dragState;
			setDragState(null);

			if (final.type === "pending-create" && !final.hasMoved) {
				const defaultEnd = clampMinutes(final.startMinutes + 60);
				openCreateModal(final.dayKey, final.startMinutes, defaultEnd);
				return;
			}

			if (final.type === "pending-move" && !final.hasMoved) {
				const entry = entries.find(e => e.id === final.entryId);
				if (entry) {
					openEditModal(entry, final.originalDayKey);
				}
				return;
			}

			if (final.type === "create") {
				const startMinutes = Math.min(final.anchorMinutes, final.currentMinutes);
				let endMinutes = Math.max(final.anchorMinutes, final.currentMinutes);
				if (Math.abs(endMinutes - startMinutes) < GRID_MINUTE_STEP) {
					endMinutes = clampMinutes(startMinutes + 60);
				}
				openCreateModal(final.dayKey, startMinutes, endMinutes);
			} else if (final.type === "move" || final.type === "resize-top" || final.type === "resize-bottom") {
				if (
					final.originalDayKey !== final.currentDayKey ||
					final.baseStartMinutes !== final.startMinutes ||
					final.baseEndMinutes !== final.endMinutes
				) {
					await updateEntryTimeFromState(final);
				}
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

	const now = new Date();
	const currentMinutesFromMidnight = now.getHours() * 60 + now.getMinutes();
	const todayKey = toYmd(now);

	return (
		<div className="flex flex-col h-full bg-white overflow-hidden">
			<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-2 sm:px-4 py-2 border-b bg-white gap-2 sm:gap-0 flex-shrink-0">
				<div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
					<span className="text-[10px] sm:text-[11px] font-semibold text-gray-600 uppercase tracking-wide hidden sm:inline">CALENDAR</span>

					<div className="flex items-center gap-1">
						<button
							className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center border rounded hover:bg-gray-50 text-gray-600 text-sm transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={zoomOut}
							title="Zoom out"
						>
							−
						</button>
						<button
							className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center border rounded hover:bg-gray-50 text-gray-600 text-sm transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={zoomIn}
							title="Zoom in"
						>
							+
						</button>
					</div>

					<div className="inline-flex rounded border overflow-hidden">
						<button
							className={`px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-medium transition-all duration-200 ${view === "week"
								? "bg-sky-500 text-white"
								: "bg-white text-gray-700 hover:bg-gray-50"
								}`}
							onClick={() => setView("week")}
						>
							Week
						</button>
						<button
							className={`px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-medium transition-all duration-200 border-l ${view === "day"
								? "bg-sky-500 text-white"
								: "bg-white text-gray-700 hover:bg-gray-50"
								}`}
							onClick={() => setView("day")}
						>
							Day
						</button>
					</div>

					<div className="flex items-center gap-1 sm:hidden ml-auto">
						<button
							className="px-2 py-1 text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={handlePrev}
						>
							&lt;
						</button>
						<button
							className="px-2 py-1 text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={handleToday}
						>
							Today
						</button>
						<button
							className="px-2 py-1 text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={handleNext}
						>
							&gt;
						</button>
					</div>
				</div>

				<div className="hidden sm:flex items-center gap-2 sm:gap-3">
					<button className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded hover:bg-gray-100 text-gray-600 transition-colors">
						<svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
						</svg>
					</button>

					<button className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-colors">
						Teammates
					</button>

					<div className="flex items-center gap-1 sm:gap-2">
						<button
							className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={handlePrev}
						>
							&lt;
						</button>
						<button
							className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={handleToday}
						>
							This week
						</button>
						<button
							className="px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs font-medium border rounded hover:bg-gray-50 text-gray-700 transition-all duration-200 hover:scale-105 active:scale-95"
							onClick={handleNext}
						>
							&gt;
						</button>
					</div>
				</div>
			</div>

			<div className="flex-1 min-h-0 flex flex-col overflow-hidden border-t bg-white">
				<div className="flex bg-white border-b text-xs shadow-sm flex-shrink-0">
					<div className="w-12 sm:w-14 md:w-16 border-r bg-white flex-shrink-0" />
					{days.map((d) => {
						const key = toYmd(d);
						const dayName = d.toLocaleDateString(undefined, { weekday: "short" });
						const monthDay = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
						const isToday = key === todayKey;
						return (
							<div
								key={key}
								className="flex-1 min-w-[100px] sm:min-w-[120px] md:min-w-[140px] border-r px-3 py-2.5 bg-white hover:bg-gray-50 cursor-pointer transition-colors"
								onClick={() => {
									setAnchorDate(d);
									setView("day");
								}}
							>
								<div className="flex flex-col gap-1">
									<div className={`text-xs font-medium transition-colors ${isToday ? "text-sky-600" : "text-gray-700"}`}>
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

				<div className="flex-1 overflow-y-auto">
					<div className="flex text-[11px] min-h-full">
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

						{days.map((d) => {
							const dayKey = toYmd(d);
							const list = entriesByDay.get(dayKey) || [];
							const dayDrag =
								dragState && (dragState.type === "create" || dragState.type === "pending-create") && dragState.dayKey === dayKey ? dragState : null;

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

								if (minutesFromMidnight < 0) minutesFromMidnight = 0;
								if (minutesFromMidnight > 24 * 60) continue;
								if (minutesFromMidnight + durationMinutes > 24 * 60) {
									durationMinutes = 24 * 60 - minutesFromMidnight;
								}

								let startMinutes = minutesFromMidnight;
								let endMinutes = minutesFromMidnight + durationMinutes;

								if (dragState && dragState.entryId === e.id && dragState.currentDayKey === dayKey) {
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
									data-day-key={dayKey}
									className="flex-1 min-w-[100px] sm:min-w-[120px] md:min-w-[140px] border-r relative cursor-default bg-white"
									onMouseDown={(ev) => handleColumnMouseDown(ev, dayKey)}
								>
									{Array.from({ length: 24 }).map((_, hour) => (
										<div
											key={hour}
											className="absolute left-0 right-0 border-t border-gray-100"
											style={{ top: (hour * 60 * scaledMinuteHeight) }}
										/>
									))}
									<div style={{ height: 24 * 60 * scaledMinuteHeight }} />

									{isToday && (
										<div
											className="absolute left-0 right-0 h-[2px] bg-red-500 z-20 pointer-events-none"
											style={{ top: (currentMinutesFromMidnight * scaledMinuteHeight) }}
										>
											<div className="absolute left-0 w-2 h-2 bg-red-500 rounded-full -translate-y-[3px]" />
										</div>
									)}

									{laidOutItems.map((item) => {
										const e = item.entry;
										const top = (item.startMinutes * scaledMinuteHeight);
										const height = Math.max(
											(item.endMinutes - item.startMinutes) * scaledMinuteHeight,
											32
										);
										const leftPct = columnWidthPct * item.column;
										const widthPct = columnWidthPct;
										const tags = parseTags(e.tags);
										const hasTags = tags.length > 0;
										const hasBillable = !!e.isBillable;
										const isActive = e.status === "active";
										const isTiny = height < 40;
										return (
											<div
												key={e.id}
												data-entry-id={e.id}
												className="group absolute rounded border border-gray-300 bg-[#faf8f5] px-1 sm:px-1.5 py-0.5 sm:py-1 overflow-hidden text-[10px] sm:text-[11px] hover:border-gray-400 hover:shadow-md cursor-pointer transition-all duration-200 hover:scale-[1.01] animate-in fade-in duration-300"
												style={{
													top,
													height,
													left: `calc(${leftPct}% + 1px)`,
													width: `calc(${widthPct}% - 2px)`,
													borderBottom: isActive ? "2px solid #ef4444" : undefined,
												}}
												title={`${e.description || "(no description)"} - ${e.projectName || "No project"}`}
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
												<div
													className="absolute inset-x-0 top-0 h-1 cursor-n-resize group-hover:bg-gray-300/50 z-10 transition-colors"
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
													className="absolute inset-x-0 bottom-0 h-1 cursor-s-resize group-hover:bg-gray-300/50 z-10 transition-colors"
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

												{isTiny ? (
													<div className="flex items-center justify-between gap-1 h-full pointer-events-none">
														<div className="text-[9px] sm:text-[10px] font-semibold text-gray-900 truncate flex-1">
															{e.description || e.projectName || "(no description)"}
														</div>
														<div className="text-[8px] sm:text-[9px] text-gray-600 font-mono tabular-nums whitespace-nowrap">
															{formatDurationWithPref(item.liveDurationSeconds, "hms")}
														</div>
													</div>
												) : (
													<div className="flex flex-col gap-0.5 h-full pointer-events-none">
														<div className="text-[10px] sm:text-[11px] font-semibold text-gray-900 truncate leading-tight">
															{e.description || "(no description)"}
														</div>

														{e.projectName ? (
															<div className="text-[9px] sm:text-[10px] text-emerald-700 truncate leading-tight">
																{e.projectName}
															</div>
														) : (
															<div className="text-[9px] sm:text-[10px] text-gray-400 truncate leading-tight">
																(Without project)
															</div>
														)}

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

									{dayDrag && dayDrag.type === "create" && (() => {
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
												className="absolute left-1 right-1 sm:left-2 sm:right-2 rounded border-2 border-dashed border-sky-400 bg-sky-100/50 pointer-events-none animate-pulse"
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
				<div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in slide-in-from-top-4 fade-in duration-200">
					<div className="px-3 py-1 text-xs rounded bg-white shadow border text-muted-foreground">
						Loading calendar…
					</div>
				</div>
			)}

			<TimeEntryModal state={modalState} onClose={() => setModalState(null)} onSaved={onModalSaved} />
		</div>
	);
}