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

// Normalize loose time input into strict "HH:MM" (Clockify-style)
// Supports:
// - "1220" -> "12:20", "930" -> "09:30", "45" -> "00:45", "1" -> "01:00"
// - "1:5" -> "01:05", "10:3" -> "10:03"
// - "1.5" -> "01:50", "2.25" -> "02:25", "0.5" -> "00:50"
// Always clamps to 00:00–23:59
export function normalizeTimeInput(raw) {
	if (raw == null) return "";
	let s = String(raw).trim();
	if (!s) return "";

	let hours = 0;
	let minutes = 0;

	// Colon format: H:M
	if (s.includes(":")) {
		const [hStr, mStr] = s.split(":");
		hours = parseInt(hStr || "0", 10);
		minutes = parseInt(mStr || "0", 10);
	} else if (s.includes(".")) {
		// Decimal where part after dot is minutes, not fraction of an hour
		const [hStr, mStrRaw] = s.split(".");
		hours = parseInt(hStr || "0", 10);
		let mStr = (mStrRaw || "").replace(/\D/g, "");
		if (mStr.length === 0) {
			minutes = 0;
		} else if (mStr.length === 1) {
			// "1.5" => "01:50" (5 -> 50)
			minutes = parseInt(mStr, 10) * 10;
		} else {
			// "2.25" -> "02:25"
			minutes = parseInt(mStr.slice(0, 2), 10);
		}
	} else if (/^\d+$/.test(s)) {
		// Pure digits, no separators
		if (s.length <= 2) {
			// Hour-only: "1" -> 01:00, "9" -> 09:00, "23" -> 23:00
			hours = parseInt(s, 10);
			minutes = 0;
		} else {
			// Last two digits are minutes: "1220" -> 12:20, "930" -> 9:30
			const hStr = s.slice(0, -2);
			const mStr = s.slice(-2);
			hours = parseInt(hStr || "0", 10);
			minutes = parseInt(mStr || "0", 10);
		}
	} else {
		// Fallback: try to parse loosely as number of hours
		const num = parseFloat(s);
		if (Number.isFinite(num)) {
			hours = Math.trunc(num);
			minutes = Math.round((num - hours) * 60);
		} else {
			hours = 0;
			minutes = 0;
		}
	}

	if (!Number.isFinite(hours)) hours = 0;
	if (!Number.isFinite(minutes)) minutes = 0;

	// Clamp into valid range
	hours = Math.min(Math.max(hours, 0), 23);
	minutes = Math.min(Math.max(minutes, 0), 59);

	const hh = String(hours).padStart(2, "0");
	const mm = String(minutes).padStart(2, "0");
	return `${hh}:${mm}`;
}


