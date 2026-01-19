
import { useEffect, useMemo, useState } from "react";
import { MoveLeft, MoveRight, X } from "lucide-react";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { timeEntryService } from "../../services/timeEntryService";
import { formatDurationWithPref, normalizeTimeInput } from "../../utils/dateUtils";
import { Input } from "../ui/input";
import ProjectSelector from "../projects/ProjectSelector";
import TagSelector from "../tags/TagSelector";

export default function TimeEntryModal({ state, onClose, onSaved }) {
    const [visible, setVisible] = useState(false);
    const [cachedState, setCachedState] = useState(null);

    // Form State
    const [description, setDescription] = useState("");
    const [projectId, setProjectId] = useState(null);
    const [date, setDate] = useState("");
    const [start, setStart] = useState("");
    const [end, setEnd] = useState("");
    const [tags, setTags] = useState([]);
    const [isBillable, setIsBillable] = useState(true);

    const [saving, setSaving] = useState(false);
    const [openMenu, setOpenMenu] = useState(false);

    // Sync state when it opens/changes
    useEffect(() => {
        if (state) {
            setCachedState(state);
            setDescription(state.description || "");
            setProjectId(state.projectId || null);
            setDate(state.date || "");
            setStart(state.start || "");
            setEnd(state.end || "");
            setTags(state.tags || []);
            setIsBillable(state.isBillable ?? true);
            setSaving(false);

            // Small delay to allow render before animating in
            requestAnimationFrame(() => setVisible(true));
        } else {
            setVisible(false);
        }
    }, [state]);

    // Focus trap and keyboard handling
    useEffect(() => {
        if (visible) {
            const handleKeyDown = (e) => {
                if (e.key === "Escape") {
                    handleClose();
                }
            };
            window.addEventListener("keydown", handleKeyDown);
            return () => window.removeEventListener("keydown", handleKeyDown);
        }
    }, [visible]);

    // Use cachedState for rendering content if state is null (closing)
    const activeState = state || cachedState;
    const isEdit = activeState?.mode === "edit";

    const durationSeconds = useMemo(() => {
        if (!date || !start || !end) return 0;
        const normStart = normalizeTimeInput(start);
        const normEnd = normalizeTimeInput(end);
        const s = new Date(`${date}T${normStart}`);
        const e = new Date(`${date}T${normEnd}`);
        if (!Number.isFinite(s.getTime()) || !Number.isFinite(e.getTime()) || e.getTime() <= s.getTime()) return 0;
        return Math.floor((e.getTime() - s.getTime()) / 1000);
    }, [date, start, end]);

    const handleClose = () => {
        setVisible(false);
        // Wait for animation to finish before notifying parent
        // This keeps the modal responsible for its own exit animation timing
        setTimeout(() => {
            onClose();
        }, 200);
    };

    const handleSplit = async () => {
        if (!isEdit || !activeState?.id || !date || !start || !end) {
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
            await timeEntryService.split(DEFAULT_WORKSPACE_ID, activeState.id, { at: midIso });
            onSaved?.();
            handleClose();
        } catch (e) {
            console.error(e);
            alert("Failed to split time entry");
        } finally {
            setSaving(false);
            setOpenMenu(false);
        }
    };

    const handleDuplicate = async () => {
        if (!isEdit || !activeState?.id) {
            setOpenMenu(false);
            return;
        }
        setSaving(true);
        try {
            await timeEntryService.copy(DEFAULT_WORKSPACE_ID, activeState.id);
            onSaved?.();
            handleClose();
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
            if (isEdit && activeState.id) {
                await timeEntryService.update(DEFAULT_WORKSPACE_ID, activeState.id, payload);
            } else {
                await timeEntryService.create(DEFAULT_WORKSPACE_ID, payload);
            }
            window.dispatchEvent(new CustomEvent("timer-updated"));
            onSaved?.();
            handleClose();
        } catch (e) {
            console.error(e);
            alert("Failed to save time entry");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!isEdit || !activeState?.id) return;
        if (!window.confirm("Delete this time entry?")) return;
        setSaving(true);
        try {
            await timeEntryService.delete(DEFAULT_WORKSPACE_ID, activeState.id);
            window.dispatchEvent(new CustomEvent("timer-updated"));
            onSaved?.();
            handleClose();
        } catch (e) {
            console.error(e);
            alert("Failed to delete time entry");
        } finally {
            setSaving(false);
        }
    };

    if (!cachedState) return null;

    return (
        <div
            className={`fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 transition-colors duration-200 
				${visible ? "bg-black/30 backdrop-blur-[1px]" : "bg-black/0 pointer-events-none"}`}
            onClick={(e) => {
                if (e.target === e.currentTarget) handleClose();
            }}
        >
            <div
                className={`w-full max-w-[95vw] sm:max-w-[460px] max-h-[95vh] sm:max-h-[90vh] bg-white rounded-lg shadow-2xl flex flex-col 
					transform transition-all duration-200 
					${visible
                        ? "opacity-100 scale-100 translate-y-0 ease-out"
                        : "opacity-0 scale-95 translate-y-2 ease-in"}`}
            >
                <div className="flex items-center justify-between px-3 sm:px-5 py-2 sm:py-3 border-b bg-gray-50/50 rounded-t-lg">
                    <h2 className="text-xs sm:text-sm font-semibold text-gray-800">
                        {isEdit ? "Edit time entry" : "Add time entry"}
                    </h2>
                    <button
                        className="text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 w-8 h-8 flex items-center justify-center transition-colors focus:ring-2 focus:ring-gray-200 focus:outline-none"
                        onClick={handleClose}
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="px-3 sm:px-5 py-3 sm:py-4 space-y-3 sm:space-y-4 overflow-y-auto">
                    <div>
                        <div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2 uppercase tracking-wide">Time and date</div>
                        <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                            <div className="h-8 sm:h-9 w-16 sm:w-20 flex items-center justify-center rounded bg-red-50 border border-red-200 text-[10px] sm:text-xs font-mono text-red-600 font-medium">
                                {formatDurationWithPref(durationSeconds, "hms")}
                            </div>

                            <div className="relative group">
                                <Input
                                    className="h-8 sm:h-9 w-14 sm:w-16 px-1 sm:px-2 text-[10px] sm:text-xs font-mono text-center border-gray-300 focus:border-sky-500 focus:ring-sky-500 transition-all hover:border-gray-400"
                                    placeholder="10:25"
                                    value={start}
                                    onChange={(e) => setStart(e.target.value)}
                                />
                            </div>
                            <span className="text-gray-400 text-xs">-</span>
                            <div className="relative group">
                                <Input
                                    className="h-8 sm:h-9 w-14 sm:w-16 px-1 sm:px-2 text-[10px] sm:text-xs font-mono text-center border-gray-300 focus:border-sky-500 focus:ring-sky-500 transition-all hover:border-gray-400"
                                    placeholder="11:12"
                                    value={end}
                                    onChange={(e) => setEnd(e.target.value)}
                                />
                            </div>

                            <div className="relative group">
                                <button className="h-8 sm:h-9 w-8 sm:w-9 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-50 hover:border-gray-400 transition-all text-gray-600">
                                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

                            <div className="text-[10px] sm:text-xs text-gray-600 font-medium ml-1">
                                {date ? new Date(date + 'T00:00').toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : ''}
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2 uppercase tracking-wide">Description</div>
                        <textarea
                            className="w-full h-14 sm:h-16 px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded resize-none focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all hover:border-gray-400"
                            placeholder="What are you working on?"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div>
                        <div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2 uppercase tracking-wide">Project</div>
                        <ProjectSelector value={projectId} onChange={setProjectId} />
                    </div>

                    <div>
                        <div className="text-[10px] sm:text-[11px] font-medium text-gray-500 mb-2 uppercase tracking-wide">Tags</div>
                        <TagSelector value={tags || []} onChange={setTags} workspaceId={DEFAULT_WORKSPACE_ID} />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                        <div className="text-[10px] sm:text-[11px] font-medium text-gray-500 uppercase tracking-wide">Billable</div>
                        <button
                            type="button"
                            className={`relative inline-flex h-5 w-9 sm:w-10 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 ${isBillable ? "bg-sky-500" : "bg-gray-200"
                                }`}
                            onClick={() => setIsBillable((v) => !v)}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${isBillable ? "translate-x-4 sm:translate-x-5" : "translate-x-0.5"
                                    }`}
                            />
                        </button>
                    </div>
                </div>

                <div className="relative flex items-center justify-between px-3 sm:px-5 py-2 sm:py-3 border-t bg-gray-50 rounded-b-lg">
                    {isEdit ? (
                        <div className="relative">
                            <button
                                type="button"
                                className="p-2 rounded hover:bg-gray-200 text-gray-500 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-200"
                                onClick={() => setOpenMenu((v) => !v)}
                                title="More actions"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" /></svg>
                            </button>
                            {openMenu && (
                                <div className="absolute bottom-full mb-2 left-0 w-32 sm:w-36 rounded-lg border border-gray-200 bg-white shadow-xl text-xs sm:text-sm text-gray-700 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200 origin-bottom-left">
                                    <button
                                        type="button"
                                        className="w-full text-left px-3 sm:px-4 py-2 hover:bg-gray-50 transition-colors duration-150"
                                        onClick={handleSplit}
                                        disabled={saving}
                                    >
                                        Split
                                    </button>
                                    <button
                                        type="button"
                                        className="w-full text-left px-3 sm:px-4 py-2 hover:bg-gray-50 transition-colors duration-150"
                                        onClick={handleDuplicate}
                                        disabled={saving}
                                    >
                                        Duplicate
                                    </button>
                                    <button
                                        type="button"
                                        className="w-full text-left px-3 sm:px-4 py-2 text-red-600 hover:bg-red-50 transition-colors duration-150 border-t"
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

                    <div className="flex gap-2 sm:gap-3">
                        <button
                            className="px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-200"
                            onClick={handleClose}
                        >
                            Cancel
                        </button>
                        <button
                            className="px-4 sm:px-6 py-1.5 text-xs sm:text-sm font-medium text-white bg-sky-500 hover:bg-sky-600 rounded shadow-sm hover:shadow transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 disabled:active:scale-100 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-sky-500"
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
