import { useState, useRef, useEffect } from "react";
import { Search, Tag } from "lucide-react";
import { cn } from "../../lib/utils";

export default function TagSelector({ value = [], onChange, workspaceId, onOpenChange, readOnly = false }) {
	const [isOpen, setIsOpen] = useState(false);
	const [search, setSearch] = useState("");
	const [tags, setTags] = useState([]);
	const [highlightedIndex, setHighlightedIndex] = useState(0);
	const containerRef = useRef(null);
	const searchInputRef = useRef(null);

	// Ensure value is always an array
	const selectedTags = Array.isArray(value) ? value : [];

	// Notify parent of open state change
	useEffect(() => {
		onOpenChange?.(isOpen);
	}, [isOpen, onOpenChange]);

	// Load tags
	useEffect(() => {
		if (isOpen) {
			fetch(`/api/workspaces/${workspaceId}/tags`)
				.then(r => r.json())
				.then(data => setTags(data?.tags || []))
				.catch(() => { });
		}
	}, [isOpen, workspaceId]);

	// Auto-focus search when opened
	useEffect(() => {
		if (isOpen && searchInputRef.current) {
			searchInputRef.current.focus();
		}
	}, [isOpen]);

	// Close on click outside
	useEffect(() => {
		function handleClickOutside(e) {
			if (containerRef.current && !containerRef.current.contains(e.target)) {
				setIsOpen(false);
			}
		}
		if (isOpen) {
			document.addEventListener("mousedown", handleClickOutside);
			return () => document.removeEventListener("mousedown", handleClickOutside);
		}
	}, [isOpen]);

	// Filter tags for display
	const filteredTags = tags.filter(t =>
		t.name?.toLowerCase().includes(search.toLowerCase())
	);

	const canCreateNew = search.trim() && !tags.find(t => t.name.toLowerCase() === search.toLowerCase());

	// Keyboard navigation
	const handleKeyDown = (e) => {
		if (readOnly) return;

		if (!isOpen) {
			if (e.key === "Enter" || e.key === " ") {
				setIsOpen(true);
				e.preventDefault();
			}
			return;
		}

		const maxIndex = filteredTags.length + (canCreateNew ? 1 : 0);

		switch (e.key) {
			case "ArrowDown":
				e.preventDefault();
				setHighlightedIndex(i => Math.min(i + 1, maxIndex - 1));
				break;
			case "ArrowUp":
				e.preventDefault();
				setHighlightedIndex(i => Math.max(i - 1, 0));
				break;
			case "Enter":
				e.preventDefault();
				if (highlightedIndex < filteredTags.length) {
					handleToggle(filteredTags[highlightedIndex]);
				} else if (canCreateNew) {
					handleCreateTag();
				}
				break;
			case " ":
				if (highlightedIndex < filteredTags.length) {
					e.preventDefault();
					handleToggle(filteredTags[highlightedIndex]);
				}
				break;
			case "Escape":
				e.preventDefault();
				setIsOpen(false);
				break;
		}
	};

	const handleToggle = (tag) => {
		const isSelected = selectedTags.some(t => t.name === tag.name);
		const newTags = isSelected
			? selectedTags.filter(t => t.name !== tag.name)
			: [...selectedTags, tag];
		onChange(newTags);
	};

	const handleCreateTag = async () => {
		if (!search.trim()) return;

		try {
			const res = await fetch(`/api/workspaces/${workspaceId}/tags`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: search.trim() })
			});

			if (res.ok) {
				const newTag = await res.json();
				setTags([...tags, newTag]);
				handleToggle(newTag);
				setSearch("");
				setHighlightedIndex(0);
			}
		} catch (err) {
			console.error('Failed to create tag:', err);
		}
	};

	// Format tags display - show max 3 tags, then add "..."
	const getDisplayText = () => {
		if (selectedTags.length === 0) return null;

		const maxVisible = 3;
		const visibleTags = selectedTags.slice(0, maxVisible);
		const hasMore = selectedTags.length > maxVisible;

		let text = visibleTags.map(t => t.name).join(", ");
		if (hasMore) {
			text += "...";
		}

		return text;
	};

	const displayText = getDisplayText();

	return (
		<div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
			{/* Trigger Button - Single Box with Comma-Separated Tags */}
			<button
				type="button"
				onClick={() => !readOnly && setIsOpen(!isOpen)}
				className={cn(
					"inline-flex items-center gap-1.5 px-2 py-1 text-xs rounded",
					"border border-transparent transition-colors",
					readOnly
						? "cursor-default text-sky-600/80"
						: "hover:border-gray-300 text-sky-600 hover:text-sky-700 cursor-pointer",
					"max-w-[200px]"
				)}
			>
				{displayText ? (
					<span className="truncate font-medium">{displayText}</span>
				) : (
					<Tag className="h-5 w-5 text-gray-400" />
				)}
			</button>

			{/* Dropdown */}
			{isOpen && (
				<div className="absolute left-0 mt-1 w-64 bg-white border border-gray-200 rounded-md shadow-lg z-[100] overflow-hidden flex flex-col">
					{/* Search */}
					<div className="p-2 border-b border-gray-100">
						<div className="relative">
							<Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
							<input
								ref={searchInputRef}
								type="text"
								placeholder="Search or add tags..."
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setHighlightedIndex(0);
								}}
								className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
							/>
						</div>
					</div>

					{/* Tag List */}
					<div className="overflow-y-auto max-h-60 py-1">
						{filteredTags.length === 0 && !canCreateNew ? (
							<div className="px-3 py-6 text-sm text-gray-400 text-center">
								{search ? "No tags found" : "No tags yet"}
							</div>
						) : (
							<>
								{filteredTags.map((tag, idx) => {
									const isSelected = selectedTags.some(t => t.name === tag.name);
									return (
										<button
											key={tag.id}
											type="button"
											onClick={() => handleToggle(tag)}
											className={cn(
												"w-full flex items-center gap-3 px-3 py-2 text-sm text-left",
												"hover:bg-gray-50 transition-colors",
												highlightedIndex === idx && "bg-gray-50"
											)}
										>
											<div className={cn(
												"w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-all",
												isSelected
													? "bg-sky-500 border-sky-500"
													: "border-gray-300 bg-white hover:border-gray-400"
											)}>
												{isSelected && (
													<svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
														<path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
													</svg>
												)}
											</div>
											<span className={cn(
												"truncate flex-1",
												isSelected ? "text-gray-900 font-medium" : "text-gray-700"
											)}>
												{tag.name}
											</span>
										</button>
									);
								})}
							</>
						)}
					</div>

					{/* Create New Tag */}
					{canCreateNew && (
						<div className="border-t border-gray-100 bg-gray-50">
							<button
								type="button"
								className={cn(
									"w-full flex items-center gap-2 px-3 py-2.5 text-sm text-sky-600 hover:bg-sky-50 transition-colors font-medium",
									highlightedIndex === filteredTags.length && "bg-sky-50"
								)}
								onClick={handleCreateTag}
							>
								<Tag className="h-4 w-4" />
								<span>Create tag "{search}"</span>
							</button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}