import { useEffect, useRef, useState } from "react";
import { timerService } from "../../services/timerService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { DollarSign, Clock3, List, Play, Square } from "lucide-react";
import ProjectSelector from "../projects/ProjectSelector";
import TagChip from "../ui/tag-chip";
import TagSelector from "../tags/TagSelector";
import TaskSelector from "../tasks/TaskSelector";
import { projectService } from "../../services/projectService";
import { timeEntryService } from "../../services/timeEntryService";

export default function TimerBar({ mode = "timer", onModeChange = () => { } }) {
	const [status, setStatus] = useState("stopped");
	const [startTime, setStartTime] = useState(null);
	const [elapsed, setElapsed] = useState(0);
	const [desc, setDesc] = useState("");
	const [projectId, setProjectId] = useState(null);
	const [tags, setTags] = useState([]);
	const [isBillable, setIsBillable] = useState(true);
	const intervalRef = useRef(null);
	const [hourlyRate, setHourlyRate] = useState(null);
	const [suggestions, setSuggestions] = useState([]);
	const [showSuggest, setShowSuggest] = useState(false);
	const [activeEntryId, setActiveEntryId] = useState(null);
	const [breakDuration, setBreakDuration] = useState(0);

	useEffect(() => {
		let mounted = true;
		const loadCurrent = () => timerService.getCurrent(DEFAULT_WORKSPACE_ID).then((res) => {
			if (!mounted) return;
			if (res?.activeEntry?.startTime) {
				setStatus("active");
				const st = new Date(res.activeEntry.startTime);
				setStartTime(st);
				// set elapsed immediately so it doesn't appear to start from 0
				setElapsed(Math.floor((Date.now() - st.getTime()) / 1000));
				setDesc(res.activeEntry.description || "");
				setProjectId(res.activeEntry.projectId || null);
				try {
					const t = res.activeEntry.tags ? JSON.parse(res.activeEntry.tags) : [];
					setTags(Array.isArray(t) ? t : []);
				} catch {
					setTags([]);
				}
				setIsBillable(!!res.activeEntry.isBillable);
				setActiveEntryId(res.activeEntry.id || null);
				setBreakDuration(res.activeEntry.breakDuration || 0);
			} else {
				setStatus("stopped");
				setStartTime(null);
				setActiveEntryId(null);
				setBreakDuration(0);
			}
		}).catch(() => { });
		loadCurrent();
		function onTimerUpdated() {
			loadCurrent();
		}
		window.addEventListener("timer-updated", onTimerUpdated);
		return () => {
			mounted = false;
			window.removeEventListener("timer-updated", onTimerUpdated);
		};
	}, []);

	// Debounced live edit update for running timer
	useEffect(() => {
		if (status !== "active" || !activeEntryId) return;
		const handle = setTimeout(() => {
			timerService.update(DEFAULT_WORKSPACE_ID, {
				timeEntryId: activeEntryId,
				description: desc,
				projectId,
				tags,
				isBillable
			}).catch(() => { });
		}, 500);
		return () => clearTimeout(handle);
	}, [desc, projectId, tags, isBillable, status, activeEntryId]);

	// load project rate when selection changes
	useEffect(() => {
		if (!projectId) { setHourlyRate(null); return; }
		projectService.list(DEFAULT_WORKSPACE_ID).then((res) => {
			const p = (res?.projects || []).find((x) => x.id === projectId);
			setHourlyRate(p?.hourlyRate ?? null);
		}).catch(() => { });
	}, [projectId]);

	useEffect(() => {
		timeEntryService.recent(DEFAULT_WORKSPACE_ID, 20).then((res) => {
			setSuggestions(res?.suggestions || []);
		}).catch(() => { });
	}, []);

	useEffect(() => {
		if (status === "active" && startTime) {
			intervalRef.current && clearInterval(intervalRef.current);
			intervalRef.current = setInterval(() => {
				setElapsed(Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000) - breakDuration));
			}, 1000);
			return () => clearInterval(intervalRef.current);
		}
		setElapsed(0);
	}, [status, startTime]);

	const onStart = async () => {
		const res = await timerService.start(DEFAULT_WORKSPACE_ID, {
			description: desc,
			projectId,
			tags,
			isBillable
		});
		setStatus("active");
		setStartTime(new Date(res.startedAt));
		// notify lists to refresh
		window.dispatchEvent(new CustomEvent("timer-updated"));
	};

	const onStop = async () => {
		const r = await timerService.stop(DEFAULT_WORKSPACE_ID).catch(async (e) => {
			alert((await e?.message) || "Failed to stop");
			throw e;
		});
		setStatus("stopped");
		setStartTime(null);
		setElapsed(0);
		window.dispatchEvent(new CustomEvent("timer-updated"));
	};

	const format = (s) => {
		const hh = String(Math.floor(s / 3600)).padStart(2, "0");
		const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
		const ss = String(s % 60).padStart(2, "0");
		return `${hh}:${mm}:${ss}`;
	};

	// keyboard shortcuts: Space -> start/stop, t/m for modes
	useEffect(() => {
		function onKey(e) {
			if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
			if (e.code === "Space") {
				e.preventDefault();
				if (status === "stopped") onStart();
				else if (status === "active") onStop();
				else if (status === "paused") onStop();
			} else if (e.key?.toLowerCase() === "t") {
				onModeChange("timer");
			} else if (e.key?.toLowerCase() === "m") {
				onModeChange("manual");
			} else if (e.key?.toLowerCase() === "p") {
				e.preventDefault();
				if (status === "active") {
					timerService.pause(DEFAULT_WORKSPACE_ID).then(() => setStatus("paused"));
				} else if (status === "paused") {
					timerService.resume(DEFAULT_WORKSPACE_ID).then(() => setStatus("active"));
				}
			}
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [status, onModeChange, desc, projectId, tags, isBillable]);

	return (
		<div className="w-full bg-white border border-gray-200 shadow-sm">
			{/* ========== MOBILE LAYOUT (< md) ========== */}
			<div className="md:hidden">
				{/* Row 1: Description Input - Full Width */}
				<div className="px-3 pt-3 pb-2 border-b border-gray-100">
					<div className="relative">
						<Input
							className="w-full h-10 px-3 text-sm border-gray-200 focus:border-blue-400 focus:ring-0"
							placeholder="What are you working on?"
							value={desc}
							onChange={(e) => setDesc(e.target.value)}
							onFocus={() => setShowSuggest(true)}
							onBlur={() => setTimeout(() => setShowSuggest(false), 120)}
						/>
						{showSuggest && suggestions.length > 0 && (
							<div className="absolute z-20 mt-1 w-full bg-white border rounded shadow-lg max-h-72 overflow-auto">
								{suggestions.map((s, idx) => (
									<button key={idx} className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b last:border-b-0" onMouseDown={() => {
										setDesc(s.description || "");
										try { const t = s.tags ? JSON.parse(s.tags) : []; setTags(Array.isArray(t) ? t : []); } catch { }
										setProjectId(s.projectId || null);
										setShowSuggest(false);
									}}>
										<div className="text-sm text-gray-800">{s.description || "(no description)"}</div>
										<div className="text-xs text-gray-500">{s.projectId ? "Project" : ""}</div>
									</button>
								))}
							</div>
						)}
					</div>
					{/* Project selector on mobile - shown below description if selected */}
					{projectId && (
						<div className="mt-2 flex items-center gap-1 text-sm text-sky-600">
							<span className="w-2 h-2 rounded-full bg-sky-500"></span>
							<ProjectSelector value={projectId} onChange={setProjectId} />
						</div>
					)}
				</div>

				{/* Row 2: Project/Tag/Billable | Timer | Start/Stop | Mode */}
				<div className="flex items-center justify-between px-3 py-2 gap-2">
					{/* Left: Project, Tag, Billable buttons */}
					<div className="flex items-center gap-2">
						{!projectId && <ProjectSelector value={projectId} onChange={setProjectId} />}
						<TagSelector value={tags} onChange={setTags} />
						<Button
							variant={isBillable ? "default" : "outline"}
							size="icon"
							className={`h-8 w-8 rounded transition-colors ${isBillable
								? "bg-slate-800 hover:bg-slate-700 text-white"
								: "border-gray-300 text-gray-500 hover:bg-gray-50"
								}`}
							onClick={() => setIsBillable((v) => !v)}
							title={isBillable ? "Billable" : "Non-billable"}
							aria-label="Billable toggle"
						>
							<DollarSign className="h-4 w-4" />
						</Button>
					</div>

					{/* Center: Timer Display */}
					<div className="font-mono text-lg text-gray-700 tabular-nums tracking-wide">
						{format(elapsed)}
					</div>

					{/* Right: Start/Stop Button + Mode Switcher */}
					<div className="flex items-center gap-2">
						{status === "active" ? (
							<Button
								className="h-8 px-4 text-xs font-semibold bg-red-500 hover:bg-red-600 text-white rounded"
								variant="secondary"
								title="Stop"
								aria-label="Stop"
								onClick={onStop}
							>
								STOP
							</Button>
						) : (
							<Button
								className="h-8 px-4 text-xs font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded"
								title="Start"
								aria-label="Start"
								onClick={async () => {
									if (status === "paused") {
										await timerService.resume(DEFAULT_WORKSPACE_ID);
										// Refresh state immediately from source of truth
										window.dispatchEvent(new CustomEvent("timer-updated"));
									} else {
										await onStart();
									}
								}}
							>
								Start
							</Button>
						)}

						{/* Mode Switcher */}
						<div className="flex flex-col gap-0.5">
							<Button
								size="icon"
								variant={mode === "timer" ? "default" : "ghost"}
								className={`h-4 w-4 rounded-sm ${mode === "timer"
									? "bg-sky-500 hover:bg-sky-600 text-white"
									: "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
									}`}
								title="Timer (t)"
								aria-label="Timer"
								onClick={() => onModeChange("timer")}
							>
								<Clock3 className="h-2.5 w-2.5" />
							</Button>
							<Button
								size="icon"
								variant={mode === "manual" ? "default" : "ghost"}
								className={`h-4 w-4 rounded-sm ${mode === "manual"
									? "bg-sky-500 hover:bg-sky-600 text-white"
									: "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
									}`}
								title="Manual (m)"
								aria-label="Manual"
								onClick={() => onModeChange("manual")}
							>
								<List className="h-2.5 w-2.5" />
							</Button>
						</div>
					</div>
				</div>

				{/* Selected Tags Display - Mobile */}
				{tags.length > 0 && (
					<div className="px-3 pb-2 flex flex-wrap gap-1">
						{tags.map((t) => (
							<TagChip key={t} text={t} onRemove={() => setTags(tags.filter((x) => x !== t))} />
						))}
					</div>
				)}
			</div>

			{/* ========== DESKTOP LAYOUT (>= md) ========== */}
			<div className="hidden md:block">
				{/* Main Timer Bar - Clockify-style grid layout */}
				<div className="grid grid-cols-[1fr_auto_auto_auto_140px_auto_auto] items-center gap-3 px-4 py-3">
					{/* Description Input - takes maximum width */}
					<div className="relative min-w-0">
						<Input
							className="w-full h-10 px-3 text-sm border-gray-200 focus:border-blue-400 focus:ring-0"
							placeholder="What are you working on?"
							value={desc}
							onChange={(e) => setDesc(e.target.value)}
							onFocus={() => setShowSuggest(true)}
							onBlur={() => setTimeout(() => setShowSuggest(false), 120)}
						/>
						{showSuggest && suggestions.length > 0 && (
							<div className="absolute z-20 mt-1 w-full bg-white border rounded shadow-lg max-h-72 overflow-auto">
								{suggestions.map((s, idx) => (
									<button key={idx} className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b last:border-b-0" onMouseDown={() => {
										setDesc(s.description || "");
										try { const t = s.tags ? JSON.parse(s.tags) : []; setTags(Array.isArray(t) ? t : []); } catch { }
										setProjectId(s.projectId || null);
										setShowSuggest(false);
									}}>
										<div className="text-sm text-gray-800">{s.description || "(no description)"}</div>
										<div className="text-xs text-gray-500">{s.projectId ? "Project" : ""}</div>
									</button>
								))}
							</div>
						)}
					</div>

					{/* Project Button */}
					<div className="flex items-center">
						<ProjectSelector value={projectId} onChange={setProjectId} />
						{projectId && (
							<div className="ml-2">
								<TaskSelector projectId={projectId} value={null} onChange={() => { }} />
							</div>
						)}
					</div>

					{/* Tag Button */}
					<div className="flex items-center">
						<TagSelector value={tags} onChange={setTags} />
					</div>

					{/* Billable Button */}
					<Button
						variant={isBillable ? "default" : "outline"}
						size="icon"
						className={`h-9 w-9 rounded transition-colors ${isBillable
							? "bg-slate-800 hover:bg-slate-700 text-white"
							: "border-gray-300 text-gray-500 hover:bg-gray-50"
							}`}
						onClick={() => setIsBillable((v) => !v)}
						title={isBillable ? "Billable" : "Non-billable"}
						aria-label="Billable toggle"
					>
						<DollarSign className="h-4 w-4" />
					</Button>

					{/* Timer Display - fixed width, monospace, center-aligned */}
					<div className="font-mono text-xl text-gray-700 text-center tabular-nums tracking-wider">
						{format(elapsed)}
					</div>

					{/* Start/Stop Button */}
					{status === "active" ? (
						<Button
							className="h-10 px-6 text-sm font-semibold bg-red-500 hover:bg-red-600 text-white rounded"
							variant="secondary"
							title="Stop"
							aria-label="Stop"
							onClick={onStop}
						>
							STOP
						</Button>
					) : (
						<Button
							className="h-10 px-6 text-sm font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded"
							title="Start"
							aria-label="Start"
							onClick={async () => {
								if (status === "paused") {
									await timerService.resume(DEFAULT_WORKSPACE_ID);
									window.dispatchEvent(new CustomEvent("timer-updated"));
								} else {
									await onStart();
								}
							}}
						>
							Start
						</Button>
					)}

					{/* Mode Switcher - Timer/Manual toggle */}
					<div className="flex flex-col gap-0.5">
						<Button
							size="icon"
							variant={mode === "timer" ? "default" : "ghost"}
							className={`h-5 w-5 rounded-sm ${mode === "timer"
								? "bg-sky-500 hover:bg-sky-600 text-white"
								: "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
								}`}
							title="Timer (t)"
							aria-label="Timer"
							onClick={() => onModeChange("timer")}
						>
							<Clock3 className="h-3 w-3" />
						</Button>
						<Button
							size="icon"
							variant={mode === "manual" ? "default" : "ghost"}
							className={`h-5 w-5 rounded-sm ${mode === "manual"
								? "bg-sky-500 hover:bg-sky-600 text-white"
								: "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
								}`}
							title="Manual (m)"
							aria-label="Manual"
							onClick={() => onModeChange("manual")}
						>
							<List className="h-3 w-3" />
						</Button>
					</div>
				</div>

				{/* Hourly Rate Display (if project selected) */}
				{hourlyRate != null && (
					<div className="px-4 pb-2">
						<span className="text-xs text-gray-500">${hourlyRate}/h</span>
					</div>
				)}

				{/* Selected Tags Display */}
				{tags.length > 0 && (
					<div className="px-4 pb-3 flex flex-wrap gap-1">
						{tags.map((t) => (
							<TagChip key={t} text={t} onRemove={() => setTags(tags.filter((x) => x !== t))} />
						))}
					</div>
				)}
			</div>
		</div>
	);
}


