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

export default function TimerBar({ mode = "timer", onModeChange = () => {} }) {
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
			} else {
				setStatus("stopped");
				setStartTime(null);
				setActiveEntryId(null);
			}
		}).catch(() => {});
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
			}).catch(() => {});
		}, 500);
		return () => clearTimeout(handle);
	}, [desc, projectId, tags, isBillable, status, activeEntryId]);

	// load project rate when selection changes
	useEffect(() => {
		if (!projectId) { setHourlyRate(null); return; }
		projectService.list(DEFAULT_WORKSPACE_ID).then((res) => {
			const p = (res?.projects || []).find((x) => x.id === projectId);
			setHourlyRate(p?.hourlyRate ?? null);
		}).catch(() => {});
	}, [projectId]);

	useEffect(() => {
		timeEntryService.recent(DEFAULT_WORKSPACE_ID, 20).then((res) => {
			setSuggestions(res?.suggestions || []);
		}).catch(() => {});
	}, []);

	useEffect(() => {
		if (status === "active" && startTime) {
			intervalRef.current && clearInterval(intervalRef.current);
			intervalRef.current = setInterval(() => {
				setElapsed(Math.floor((Date.now() - startTime.getTime()) / 1000));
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
		<div className="w-full bg-white border rounded-md px-3 sm:px-4 py-2 flex items-center gap-2">
			<div className="flex-1 relative">
				<Input placeholder="What are you working on?" value={desc} onChange={(e) => setDesc(e.target.value)} onFocus={() => setShowSuggest(true)} onBlur={() => setTimeout(() => setShowSuggest(false), 120)} />
				{showSuggest && suggestions.length > 0 && (
					<div className="absolute z-20 mt-1 w-full bg-white border rounded shadow max-h-72 overflow-auto">
						{suggestions.map((s, idx) => (
							<button key={idx} className="w-full text-left px-3 py-2 hover:bg-accent" onMouseDown={() => {
								setDesc(s.description || "");
								try { const t = s.tags ? JSON.parse(s.tags) : []; setTags(Array.isArray(t) ? t : []); } catch {}
								setProjectId(s.projectId || null);
								setShowSuggest(false);
							}}>
								<div className="text-sm">{s.description || "(no description)"}</div>
								<div className="text-xs text-muted-foreground">{s.projectId ? "Project" : ""}</div>
							</button>
						))}
					</div>
				)}
			</div>
			<div className="hidden md:inline-flex">
				<ProjectSelector value={projectId} onChange={setProjectId} />
			</div>
			{projectId && (
				<div className="hidden md:inline-flex">
					<TaskSelector projectId={projectId} value={null} onChange={() => {}} />
				</div>
			)}
			<div className="hidden md:inline-flex items-center gap-2">
				<TagSelector value={tags} onChange={setTags} />
				<div className="hidden xl:flex flex-wrap gap-1 max-w-[16rem]">
					{tags.map((t) => (
						<TagChip key={t} text={t} onRemove={() => setTags(tags.filter((x) => x !== t))} />
					))}
				</div>
			</div>
			<div className="hidden lg:inline-flex items-center gap-2">
				<Button variant={isBillable ? "default" : "outline"} onClick={() => setIsBillable((v) => !v)} title={isBillable ? "Billable" : "Non-billable"} aria-label="Billable toggle">
					<DollarSign className="h-4 w-4" />
				</Button>
				{hourlyRate != null && <span className="text-xs text-muted-foreground">${hourlyRate}/h</span>}
			</div>
			<div className="ml-auto flex items-center gap-4">
				<div className="font-mono text-lg sm:text-2xl w-28 sm:w-36 text-right">{format(elapsed)}</div>
				<div className="flex items-center gap-2">
					{status === "active" ? (
						<Button className="h-11 px-5 text-sm font-semibold" variant="secondary" title="Stop" aria-label="Stop" onClick={onStop}>Stop</Button>
					) : (
						<Button className="h-11 px-5 text-sm font-semibold" title="Start" aria-label="Start" onClick={async () => {
							if (status === "paused") {
								await timerService.resume(DEFAULT_WORKSPACE_ID);
								setStatus("active");
								setStartTime(new Date());
								window.dispatchEvent(new CustomEvent("timer-updated"));
							} else {
								await onStart();
							}
						}}>Start</Button>
					)}
					
					<div className="flex flex-col gap-1 justify-center">
						<Button
							size="icon"
							variant={mode === "timer" ? "default" : "outline"}
							className="h-7 w-7"
							title="Timer (t)"
							aria-label="Timer"
							onClick={() => onModeChange("timer")}
						>
							<Clock3 className="h-3 w-3" />
						</Button>
						<Button
							size="icon"
							variant={mode === "manual" ? "default" : "outline"}
							className="h-7 w-7"
							title="Manual (m)"
							aria-label="Manual"
							onClick={() => onModeChange("manual")}
						>
							<List className="h-3 w-3" />
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}


