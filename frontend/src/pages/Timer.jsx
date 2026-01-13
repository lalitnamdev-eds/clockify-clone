import TimerBar from "../components/timer/TimerBar.jsx";
import TimeEntryList from "../components/time-entries/TimeEntryList.jsx";
import ManualEntryBar from "../components/timer/ManualEntryBar.jsx";
import { useEffect, useState } from "react";
import { timeEntryService } from "../services/timeEntryService.js";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants.js";
import { formatDuration } from "../utils/dateUtils.js";

export default function TimerPage() {
	const [mode, setMode] = useState("timer"); // 'timer' | 'manual'
	const [reloadKey, setReloadKey] = useState(0);
	const [weekTotal, setWeekTotal] = useState(null);

	async function fetchWeekTotal() {
		const today = new Date();
		const day = today.getDay(); // 0 Sun - 6 Sat
		const monday = new Date(today);
		monday.setDate(today.getDate() - ((day + 6) % 7));
		const promises = [];
		for (let i = 0; i < 7; i++) {
			const d = new Date(monday);
			d.setDate(monday.getDate() + i);
			const dateStr = d.toISOString().slice(0, 10);
			promises.push(timeEntryService.listTrackerByDate(DEFAULT_WORKSPACE_ID, dateStr));
		}
		const results = await Promise.all(promises);
		const total = results.flatMap(r => r?.timeEntries || []).reduce((acc, e) => acc + (e.duration || 0), 0);
		setWeekTotal(total);
	}

	// fetch week totals when toggling reloadKey
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(() => { fetchWeekTotal(); }, [reloadKey]);

	// show both bars; use small toggles in TimerBar already, but expose quick toggle here too if needed later
	return (
		<div className="flex flex-col h-full bg-gray-50 overflow-hidden">
			<div className="p-4 pb-2 bg-gray-50 shrink-0">
				{mode === "timer" ? (
					<TimerBar mode={mode} onModeChange={setMode} />
				) : (
					<ManualEntryBar onSaved={() => setReloadKey((k) => k + 1)} onModeChange={setMode} mode={mode} />
				)}
			</div>

			<div className="flex-1 overflow-y-auto p-4 pt-2">
				<TimeEntryList key={reloadKey} />
			</div>
		</div>
	);
}


