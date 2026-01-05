export function formatDuration(seconds) {
	if (!seconds || seconds < 0) seconds = 0;
	const hh = String(Math.floor(seconds / 3600)).padStart(2, "0");
	const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
	const ss = String(seconds % 60).padStart(2, "0");
	return `${hh}:${mm}:${ss}`;
}

export function formatDurationWithPref(seconds, pref = "hms") {
	if (!seconds || seconds < 0) seconds = 0;
	if (pref === "decimal") {
		const hours = seconds / 3600;
		return hours.toFixed(2);
	}
	const hh = String(Math.floor(seconds / 3600)).padStart(2, "0");
	const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
	if (pref === "hm") {
		return `${hh}:${mm}`;
	}
	const ss = String(seconds % 60).padStart(2, "0");
	return `${hh}:${mm}:${ss}`;
}

export function isSameDay(isoA, isoB) {
	const a = new Date(isoA);
	const b = new Date(isoB);
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

export function todayIso() {
	return new Date().toISOString();
}


