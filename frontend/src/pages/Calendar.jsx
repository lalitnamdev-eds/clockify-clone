import { useEffect, useMemo, useState } from "react";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";
import { timeEntryService } from "../services/timeEntryService";
import { formatDurationWithPref } from "../utils/dateUtils";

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

export default function CalendarPage() {
	const [view, setView] = useState("week"); // "week" | "day"
	const [anchorDate, setAnchorDate] = useState(() => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		return d;
	});
	const [entries, setEntries] = useState([]);
	const [loading, setLoading] = useState(false);
	const [tick, setTick] = useState(0); // for active duration updates

	// Re-tick every 60s for active blocks
	useEffect(() => {
		const id = setInterval(() => setTick((v) => v + 1), 60000);
		return () => clearInterval(id);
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
		const load = async () => {
			try {
				setLoading(true);
				const start = toYmd(rangeStart);
				const end = toYmd(rangeEnd);
				const res = await timeEntryService.listCalendar(DEFAULT_WORKSPACE_ID, start, end);
				setEntries(res?.timeEntries || []);
			} catch {
				// ignore for now
			} finally {
				setLoading(false);
			}
		};
		load();
	}, [rangeStart, rangeEnd]);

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

	return (
		<div className="flex flex-col h-full">
			<div className="flex items-center justify-between mb-3">
				<div className="flex items-center gap-2">
					<h2 className="text-lg font-semibold">Calendar</h2>
					<span className="text-sm text-muted-foreground">
						{view === "week" ? "Week view" : "Day view"}
					</span>
				</div>
				<div className="flex items-center gap-2 text-sm">
					<button className="px-2 py-1 border rounded" onClick={handleToday}>Today</button>
					<button className="px-2 py-1 border rounded" onClick={handlePrev}>{"<"}</button>
					<button className="px-2 py-1 border rounded" onClick={handleNext}>{">"}</button>
					<div className="ml-4 inline-flex rounded border overflow-hidden">
						<button
							className={`px-3 py-1 ${view === "day" ? "bg-sky-500 text-white" : "bg-background"}`}
							onClick={() => setView("day")}
						>
							Day
						</button>
						<button
							className={`px-3 py-1 ${view === "week" ? "bg-sky-500 text-white" : "bg-background"}`}
							onClick={() => setView("week")}
						>
							Week
						</button>
					</div>
					<div className="ml-4 text-sm font-medium">
						Week total:&nbsp;{formatDurationWithPref(weekTotalSeconds, "hms")}
					</div>
				</div>
			</div>

			<div className="flex-1 overflow-auto border rounded bg-white">
				{/* Header row: day names + totals */}
				<div className="sticky top-0 z-10 flex bg-white border-b text-xs">
					<div className="w-12 border-r bg-muted/50" />
					{days.map((d) => {
						const key = toYmd(d);
						const label = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
						return (
							<div key={key} className="flex-1 min-w-[120px] border-r px-2 py-2">
								<div className="flex items-center justify-between gap-2">
									<span className="font-medium">{label}</span>
									<span className="text-muted-foreground">
										{formatDurationWithPref(totalSecondsForDay(key), "hms")}
									</span>
								</div>
							</div>
						);
					})}
				</div>

				{/* Body: hours grid + entries */}
				<div className="flex text-[11px]">
					{/* Time labels */}
					<div className="w-12 border-r relative">
						{Array.from({ length: 24 }).map((_, hour) => (
							<div
								key={hour}
								className="absolute left-0 right-0 border-t border-dashed border-gray-200 text-right pr-1"
								style={{ top: hour * 60 * MINUTE_HEIGHT }}
							>
								<span className="text-xs text-muted-foreground">
									{String(hour).padStart(2, "0")}:00
								</span>
							</div>
						))}
						<div style={{ height: 24 * 60 * MINUTE_HEIGHT }} />
					</div>

					{/* Day columns */}
					{days.map((d) => {
						const dayKey = toYmd(d);
						const list = entriesByDay.get(dayKey) || [];
						return (
							<div key={dayKey} className="flex-1 min-w-[120px] border-r relative">
								{/* Hour lines */}
								{Array.from({ length: 24 }).map((_, hour) => (
									<div
										key={hour}
										className="absolute left-0 right-0 border-t border-dashed border-gray-100"
										style={{ top: hour * 60 * MINUTE_HEIGHT }}
									/>
								))}
								<div style={{ height: 24 * 60 * MINUTE_HEIGHT }} />

								{/* Entries for this day */}
								{list.map((e) => {
									const start = new Date(e.startTime);
									let end = e.endTime ? new Date(e.endTime) : null;
									const now = new Date();
									if (e.status === "active" && (!end || isNaN(end.getTime()))) {
										end = now;
									}
									if (!end || isNaN(start.getTime()) || isNaN(end.getTime())) return null;
									let minutesFromMidnight = start.getHours() * 60 + start.getMinutes();
									let durationMinutes = Math.max(0, (end.getTime() - start.getTime()) / 60000);

									// Clamp within day (same-day forward rule)
									if (minutesFromMidnight < 0) minutesFromMidnight = 0;
									if (minutesFromMidnight > 24 * 60) return null;
									if (minutesFromMidnight + durationMinutes > 24 * 60) {
										durationMinutes = 24 * 60 - minutesFromMidnight;
									}

									const top = minutesFromMidnight * MINUTE_HEIGHT;
									const height = Math.max(durationMinutes * MINUTE_HEIGHT, 20); // min height for visibility

									return (
										<div
											key={e.id}
											className="absolute left-1 right-1 rounded border border-sky-300 bg-sky-50 px-1 py-0.5 overflow-hidden shadow-sm text-[11px]"
											style={{ top, height }}
											title={e.description || "(no description)"}
										>
											<div className="flex items-center justify-between gap-1 mb-0.5">
												<div className="truncate font-medium">
													{e.description || "(no description)"}
												</div>
												<div className="whitespace-nowrap text-[10px] text-muted-foreground">
													{formatDurationWithPref(
														e.status === "active"
															? Math.floor((Date.now() - start.getTime()) / 1000)
															: e.duration || 0,
														"hms"
													)}
												</div>
											</div>
											<div className="flex items-center justify-between gap-1">
												<div className="flex items-center gap-1 min-w-0">
													<span className="inline-block w-2 h-2 rounded-full bg-cyan-500 flex-shrink-0" />
													<span className="truncate text-[10px] text-cyan-800">
														{e.projectName || "No project"}
													</span>
												</div>
												{e.isBillable ? (
													<span className="text-[10px] text-sky-700 font-semibold">$</span>
												) : null}
											</div>
										</div>
									);
								})}
							</div>
						);
					})}
				</div>

				{loading && (
					<div className="absolute inset-x-0 top-10 flex justify-center pointer-events-none">
						<div className="px-3 py-1 text-xs rounded bg-white shadow border text-muted-foreground">
							Loading calendar…
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
