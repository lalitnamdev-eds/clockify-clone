import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "../ui/button";
import TagChip from "../ui/tag-chip";
import { Tag, X } from "lucide-react";
import { cn } from "../../lib/utils";

export default function TagSelector({ value = [], onChange }) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const containerRef = useRef(null);

	useEffect(() => {
		function onDocClick(e) {
			if (!containerRef.current) return;
			if (!containerRef.current.contains(e.target)) setOpen(false);
		}
		document.addEventListener("mousedown", onDocClick);
		return () => document.removeEventListener("mousedown", onDocClick);
	}, []);

	const tags = Array.isArray(value) ? value : [];
	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) return tags;
		return tags.filter((t) => t.toLowerCase().includes(q));
	}, [tags, query]);

	function addTag(name) {
		const trimmed = name.trim();
		if (!trimmed) return;
		const next = Array.from(new Set([...(tags || []), trimmed]));
		onChange?.(next);
		setQuery("");
	}

	return (
		<div className="relative" ref={containerRef}>
			<Button variant="outline" type="button" onClick={() => setOpen((v) => !v)} title="Tags" aria-label="Tags">
				<Tag className="h-4 w-4" />
			</Button>
			{open && (
				<div className="absolute right-0 z-20 mt-2 w-80 rounded-md border bg-white shadow">
					<div className="p-2 flex items-center gap-2">
						<input
							autoFocus
							className="h-9 w-full border rounded px-2"
							placeholder="Add/Search tags"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") addTag(query);
							}}
						/>
						<Button size="sm" onClick={() => addTag(query)}>Add</Button>
					</div>
					<div className="px-2 pb-2">
						{tags.length === 0 && <div className="text-sm text-muted-foreground px-1 py-2">No tags yet. Start typing to create one.</div>}
						<div className="flex flex-wrap gap-1">
							{tags.map((t) => (
								<TagChip key={t} text={t} onRemove={() => onChange?.(tags.filter((x) => x !== t))} />
							))}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}


