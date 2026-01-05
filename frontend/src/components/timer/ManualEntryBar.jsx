import { useEffect, useMemo, useState } from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import ProjectSelector from "../projects/ProjectSelector";
import TagChip from "../ui/tag-chip";
import { timeEntryService } from "../../services/timeEntryService";
import { Clock3, List, CalendarDays } from "lucide-react";
import TagSelector from "../tags/TagSelector";
import TaskSelector from "../tasks/TaskSelector";

function toTodayISO() {
	const d = new Date();
	return d.toISOString().slice(0, 10);
}

export default function ManualEntryBar({ onSaved, mode = "manual", onModeChange = () => {} }) {
	const [description, setDescription] = useState("");
	const [projectId, setProjectId] = useState(null);
	const [tags, setTags] = useState([]);
	const [isBillable, setIsBillable] = useState(true);
	const [date, setDate] = useState(toTodayISO());
	const [startTime, setStartTime] = useState("");
	const [endTime, setEndTime] = useState("");
	const [durationString, setDurationString] = useState("");
	const [saving, setSaving] = useState(false);

	const canSubmit = useMemo(() => {
		return date && ((startTime && endTime) || durationString);
	}, [date, startTime, endTime, durationString]);

	const onAddTag = () => {
		const val = prompt("Add tag");
		if (!val) return;
		const parts = val.split(",").map((s) => s.trim()).filter(Boolean);
		setTags((prev) => Array.from(new Set([...prev, ...parts])));
	};

	const onSubmit = async () => {
		if (!canSubmit) return;
		setSaving(true);
		try {
			const payload = {
				date,
				projectId,
				description,
				isBillable,
				tags,
			};
			if (startTime && endTime) {
				payload.startTime = startTime;
				payload.endTime = endTime;
			} else {
				payload.durationString = durationString;
			}
			await timeEntryService.createManual(DEFAULT_WORKSPACE_ID, payload);
			setDescription("");
			setProjectId(null);
			setTags([]);
			setIsBillable(true);
			setStartTime("");
			setEndTime("");
			setDurationString("");
			onSaved?.();
		} catch (e) {
			alert("Failed to save manual entry");
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="w-full bg-white border rounded-md px-3 sm:px-4 py-2 flex items-center gap-2">
			<div className="flex-1">
				<Input placeholder="What are you working on?" value={description} onChange={(e) => setDescription(e.target.value)} />
			</div>
			<ProjectSelector value={projectId} onChange={setProjectId} />
			{projectId && <TaskSelector projectId={projectId} value={null} onChange={() => {}} />}
			<Button variant={isBillable ? "default" : "outline"} onClick={() => setIsBillable((v) => !v)}>$</Button>
			<div className="hidden md:flex items-center gap-2">
				<TagSelector value={tags} onChange={setTags} />
				<div className="flex gap-1 max-w-[12rem] overflow-hidden">
					{tags.map((t) => <TagChip key={t} text={t} onRemove={() => setTags(tags.filter((x) => x !== t))} />)}
				</div>
			</div>
			<div className="relative">
				<Button variant="outline" type="button" title="Pick date and time" aria-label="Pick date and time" onClick={(e) => {
					const panel = e.currentTarget.nextElementSibling;
					if (panel) panel.classList.toggle("hidden");
				}}>
					<CalendarDays className="h-4 w-4" />
				</Button>
				<div className="absolute hidden z-20 mt-2 w-[360px] rounded-md border bg-white shadow p-3">
					<div className="grid grid-cols-3 gap-2 items-center">
						<span className="text-xs text-muted-foreground">Date</span>
						<input className="col-span-2 h-9 w-full border rounded px-2" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
						<span className="text-xs text-muted-foreground">Start</span>
						<input className="col-span-2 h-9 w-full border rounded px-2" placeholder="HH:MM" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
						<span className="text-xs text-muted-foreground">End</span>
						<input className="col-span-2 h-9 w-full border rounded px-2" placeholder="HH:MM" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
						<span className="text-xs text-muted-foreground">or Duration</span>
						<input className="col-span-2 h-9 w-full border rounded px-2" placeholder="2h, 2:30, :30, .5" value={durationString} onChange={(e) => setDurationString(e.target.value)} />
					</div>
				</div>
			</div>
			<div className="ml-auto flex items-center gap-2">
				<Button className="h-10 px-6" disabled={!canSubmit || saving} onClick={onSubmit}>Add</Button>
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
	);
}


