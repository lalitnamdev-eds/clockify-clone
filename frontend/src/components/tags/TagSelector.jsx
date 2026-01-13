import { useState, useRef, useEffect } from "react";
import { Search, Plus, X, Tag } from "lucide-react";
import { cn } from "../../lib/utils";

export default function TagSelector({ value = [], onChange, workspaceId }) {
	const [isOpen, setIsOpen] = useState(false);
	const [search, setSearch] = useState("");
	const [tags, setTags] = useState([]);
	const [highlightedIndex, setHighlightedIndex] = useState(0);
	const containerRef = useRef(null);
	const searchInputRef = useRef(null);

	// Ensure value is always an array
	const selectedTags = Array.isArray(value) ? value : [];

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

	// Filter tags for display, but KEEP selected ones in the list
	const filteredTags = tags.filter(t =>
		t.name?.toLowerCase().includes(search.toLowerCase())
	);

	const canCreateNew = search.trim() && !tags.find(t => t.name.toLowerCase() === search.toLowerCase());

	// Keyboard navigation
	const handleKeyDown = (e) => {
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
					handleToggle(filteredTags[highlightedIndex].name);
				} else if (canCreateNew) {
					handleCreateTag();
				}
				break;
			case " ":
				// Space toggles checkbox if an item is highlighted
				if (highlightedIndex < filteredTags.length) {
					e.preventDefault();
					handleToggle(filteredTags[highlightedIndex].name);
				}
				break;
			case "Escape":
				e.preventDefault();
				setIsOpen(false);
				break;
		}
	};

	const handleToggle = (tagName) => {
		const newTags = selectedTags.includes(tagName)
			? selectedTags.filter(t => t !== tagName)
			: [...selectedTags, tagName];
		onChange(newTags);
		// Note: We don't close the dropdown or reset search on toggle to allow multi-select
	};

	const handleRemove = (tagName, e) => {
		e?.stopPropagation();
		onChange(selectedTags.filter(t => t !== tagName));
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
				handleToggle(newTag.name);
				setSearch("");
				setHighlightedIndex(0);
			}
		} catch (err) {
			console.error('Failed to create tag:', err);
		}
	};

	return (
		<div ref={containerRef} className="relative w-full" onKeyDown={handleKeyDown}>
			{/* Trigger Button */}
			<div
				role="button"
				tabIndex={0}
				onClick={() => setIsOpen(!isOpen)}
				className={cn(
					"w-full flex items-center gap-1.5 px-2 py-1 text-sm rounded cursor-pointer",
					"border border-transparent hover:border-gray-300 transition-colors",
					"text-left min-h-[32px] group",
					selectedTags.length > 0 ? "flex-wrap" : ""
				)}
			>
				{selectedTags.length > 0 ? (
					<div className="flex flex-wrap gap-1">
						{selectedTags.map(tag => (
							<span
								key={tag}
								className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-sm bg-gray-100 text-gray-700 border border-gray-200"
							>
								<span className="truncate max-w-[100px]">{tag}</span>
								<X
									className="h-3 w-3 hover:text-red-500 flex-shrink-0 cursor-pointer"
									onClick={(e) => handleRemove(tag, e)}
								/>
							</span>
						))}
						<Plus className="h-3.5 w-3.5 text-gray-400 group-hover:text-sky-500 self-center ml-1" />
					</div>
				) : (
					<span className="text-gray-400 flex items-center gap-1.5">
						<Plus className="h-4 w-4" />
						<span>Add tags</span>
					</span>
				)}
			</div>

			{/* Dropdown */}
			{isOpen && (
				<div className="absolute left-0 mt-1 w-64 bg-white border border-gray-200 rounded shadow-xl z-[100] overflow-hidden flex flex-col">
					{/* Search */}
					<div className="p-2 border-b border-gray-100">
						<div className="relative">
							<Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
							<input
								ref={searchInputRef}
								type="text"
								placeholder="Add/Search tags"
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setHighlightedIndex(0);
								}}
								className="w-full pl-9 pr-3 py-2 text-sm border-none focus:ring-0 outline-none"
							/>
						</div>
					</div>

					{/* Tag List */}
					<div className="overflow-y-auto max-h-60 py-1">
						{filteredTags.length === 0 && !canCreateNew ? (
							<div className="px-3 py-4 text-sm text-gray-400 text-center">
								{search ? "No tags found" : "No tags available"}
							</div>
						) : (
							<>
								{filteredTags.map((tag, idx) => {
									const isSelected = selectedTags.includes(tag.name);
									return (
										<button
											key={tag.id}
											type="button"
											onClick={() => handleToggle(tag.name)}
											className={cn(
												"w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left",
												"hover:bg-gray-50 transition-colors",
												highlightedIndex === idx && "bg-gray-50"
											)}
										>
											<div className={cn(
												"w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors",
												isSelected ? "bg-sky-500 border-sky-500" : "border-gray-300 bg-white"
											)}>
												{isSelected && (
													<svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
													</svg>
												)}
											</div>
											<span className={cn(
												"truncate",
												isSelected ? "text-gray-900 font-medium" : "text-gray-700 font-normal"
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
						<div className="border-t border-gray-100">
							<button
								type="button"
								className={cn(
									"w-full flex items-center gap-2 px-3 py-2.5 text-sm text-sky-600 hover:bg-sky-50 transition-colors",
									highlightedIndex === filteredTags.length && "bg-sky-50"
								)}
								onClick={handleCreateTag}
							>
								<Plus className="h-4 w-4" />
								<span>Create "{search}"</span>
							</button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}