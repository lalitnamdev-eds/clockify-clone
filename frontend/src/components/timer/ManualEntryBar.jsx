import { useEffect, useMemo, useState } from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { normalizeTimeInput } from "../../utils/dateUtils";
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

export default function ManualEntryBar({ onSaved, mode = "manual", onModeChange = () => { } }) {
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

	const handleTimeBlur = (field) => (e) => {
		const value = e.target.value;
		const normalized = normalizeTimeInput(value);
		if (field === "start") setStartTime(normalized);
		if (field === "end") setEndTime(normalized);
	};

	const handleTimeKeyDown = (field) => (e) => {
		if (e.key === "Enter") {
			e.preventDefault();
			const value = e.currentTarget.value;
			const normalized = normalizeTimeInput(value);
			if (field === "start") setStartTime(normalized);
			if (field === "end") setEndTime(normalized);
		}
	};

	const onSubmit = async () => {
		if (!canSubmit) return;
		setSaving(true);
		try {
			// Normalize times once before building payload
			const normStart = startTime ? normalizeTimeInput(startTime) : "";
			const normEnd = endTime ? normalizeTimeInput(endTime) : "";
			if (normStart && startTime !== normStart) setStartTime(normStart);
			if (normEnd && endTime !== normEnd) setEndTime(normEnd);

			// If both provided, enforce same-day forward-only (no implicit rollover)
			if (normStart && normEnd) {
				const sTest = new Date(`${date}T${normStart}`);
				const eTest = new Date(`${date}T${normEnd}`);
				if (isNaN(sTest.getTime()) || isNaN(eTest.getTime())) {
					alert("Invalid start or end time");
					setSaving(false);
					return;
				}
				if (eTest.getTime() <= sTest.getTime()) {
					alert("End time must be after start time");
					setSaving(false);
					return;
				}
			}

			const payload = {
				date,
				projectId,
				description,
				isBillable,
				tags,
			};
			if (normStart && normEnd) {
				// Convert local date + time to UTC ISO strings
				const s = new Date(`${date}T${normStart}`);
				const e = new Date(`${date}T${normEnd}`);
				if (!isNaN(s.getTime()) && !isNaN(e.getTime())) {
					payload.startTime = s.toISOString();
					payload.endTime = e.toISOString();
				} else {
					// Fallback: send normalized strings for backend validation
					payload.startTime = normStart;
					payload.endTime = normEnd;
				}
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
		<div className="w-full bg-white border border-gray-200 shadow-sm">
			{/* ========== MOBILE LAYOUT (< md) ========== */}
			<div className="md:hidden">
				{/* Row 1: Description Input - Full Width */}
				<div className="px-3 pt-3 pb-2 border-b border-gray-100">
					<Input
						className="w-full h-10 px-3 text-sm border-gray-200 focus:border-blue-400 focus:ring-0"
						placeholder="What are you working on?"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
					/>
					{/* Project selector on mobile - shown below description if selected */}
					{projectId && (
						<div className="mt-2 flex items-center gap-1 text-sm text-sky-600">
							<span className="w-2 h-2 rounded-full bg-sky-500"></span>
							<ProjectSelector value={projectId} onChange={setProjectId} />
						</div>
					)}
				</div>

				{/* Row 2: Project/Tag/Billable/Calendar | Add | Mode */}
				<div className="flex items-center justify-between px-3 py-2 gap-2">
					{/* Left: Project, Tag, Billable, Calendar buttons */}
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
							$
						</Button>

						{/* Calendar/Date Picker */}
						<div className="relative">
							<Button
								variant="outline"
								size="icon"
								className="h-8 w-8 border-gray-300 text-gray-500 hover:bg-gray-50"
								type="button"
								title="Pick date and time"
								aria-label="Pick date and time"
								onClick={(e) => {
									const panel = e.currentTarget.nextElementSibling;
									if (panel) panel.classList.toggle("hidden");
								}}
							>
								<CalendarDays className="h-4 w-4" />
							</Button>
							<div className="absolute hidden z-20 right-0 mt-2 w-[280px] rounded-md border border-gray-200 bg-white shadow-lg p-3">
								<div className="grid grid-cols-3 gap-2 items-center">
									<span className="text-xs text-gray-500 font-medium">Date</span>
									<input
										className="col-span-2 h-8 w-full border border-gray-200 rounded px-2 text-sm focus:border-blue-400 outline-none"
										type="date"
										value={date}
										onChange={(e) => setDate(e.target.value)}
									/>
									<span className="text-xs text-gray-500 font-medium">Start</span>
									<input
										className="col-span-2 h-8 w-full border border-gray-200 rounded px-2 text-sm focus:border-blue-400 outline-none"
										placeholder="HH:MM"
										value={startTime}
										onChange={(e) => setStartTime(e.target.value)}
										onBlur={handleTimeBlur("start")}
										onKeyDown={handleTimeKeyDown("start")}
									/>
									<span className="text-xs text-gray-500 font-medium">End</span>
									<input
										className="col-span-2 h-8 w-full border border-gray-200 rounded px-2 text-sm focus:border-blue-400 outline-none"
										placeholder="HH:MM"
										value={endTime}
										onChange={(e) => setEndTime(e.target.value)}
										onBlur={handleTimeBlur("end")}
										onKeyDown={handleTimeKeyDown("end")}
									/>
									<span className="text-xs text-gray-500 font-medium">Duration</span>
									<input
										className="col-span-2 h-8 w-full border border-gray-200 rounded px-2 text-sm focus:border-blue-400 outline-none"
										placeholder="2h, 2:30"
										value={durationString}
										onChange={(e) => setDurationString(e.target.value)}
									/>
								</div>
							</div>
						</div>
					</div>

					{/* Right: Add Button + Mode Switcher */}
					<div className="flex items-center gap-2">
						<Button
							className="h-8 px-4 text-xs font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded"
							disabled={!canSubmit || saving}
							onClick={onSubmit}
						>
							Add
						</Button>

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
				{/* Main Manual Entry Bar - Clockify-style grid layout */}
				<div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto_auto] items-center gap-3 px-4 py-3">
					{/* Description Input - takes maximum width */}
					<div className="min-w-0">
						<Input
							className="w-full h-10 px-3 text-sm border-gray-200 focus:border-blue-400 focus:ring-0"
							placeholder="What are you working on?"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
						/>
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
						$
					</Button>

					{/* Calendar/Date Picker Button */}
					<div className="relative">
						<Button
							variant="outline"
							size="icon"
							className="h-9 w-9 border-gray-300 text-gray-500 hover:bg-gray-50"
							type="button"
							title="Pick date and time"
							aria-label="Pick date and time"
							onClick={(e) => {
								const panel = e.currentTarget.nextElementSibling;
								if (panel) panel.classList.toggle("hidden");
							}}
						>
							<CalendarDays className="h-4 w-4" />
						</Button>
						<div className="absolute hidden z-20 right-0 mt-2 w-[360px] rounded-md border border-gray-200 bg-white shadow-lg p-4">
							<div className="grid grid-cols-3 gap-3 items-center">
								<span className="text-xs text-gray-500 font-medium">Date</span>
								<input
									className="col-span-2 h-9 w-full border border-gray-200 rounded px-3 text-sm focus:border-blue-400 outline-none"
									type="date"
									value={date}
									onChange={(e) => setDate(e.target.value)}
								/>
								<span className="text-xs text-gray-500 font-medium">Start</span>
								<input
									className="col-span-2 h-9 w-full border border-gray-200 rounded px-3 text-sm focus:border-blue-400 outline-none"
									placeholder="HH:MM"
									value={startTime}
									onChange={(e) => setStartTime(e.target.value)}
									onBlur={handleTimeBlur("start")}
									onKeyDown={handleTimeKeyDown("start")}
								/>
								<span className="text-xs text-gray-500 font-medium">End</span>
								<input
									className="col-span-2 h-9 w-full border border-gray-200 rounded px-3 text-sm focus:border-blue-400 outline-none"
									placeholder="HH:MM"
									value={endTime}
									onChange={(e) => setEndTime(e.target.value)}
									onBlur={handleTimeBlur("end")}
									onKeyDown={handleTimeKeyDown("end")}
								/>
								<span className="text-xs text-gray-500 font-medium">or Duration</span>
								<input
									className="col-span-2 h-9 w-full border border-gray-200 rounded px-3 text-sm focus:border-blue-400 outline-none"
									placeholder="2h, 2:30, :30, .5"
									value={durationString}
									onChange={(e) => setDurationString(e.target.value)}
								/>
							</div>
						</div>
					</div>

					{/* Add Button */}
					<Button
						className="h-10 px-6 text-sm font-semibold bg-sky-500 hover:bg-sky-600 text-white rounded"
						disabled={!canSubmit || saving}
						onClick={onSubmit}
					>
						Add
					</Button>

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


