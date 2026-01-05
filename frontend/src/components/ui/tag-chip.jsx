import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export default function TagChip({ text, onRemove, className }) {
	return (
		<span className={cn("inline-flex items-center gap-1 rounded-md bg-secondary text-secondary-foreground px-2 py-0.5 text-xs", className)}>
			<span className="truncate max-w-[10rem]">{text}</span>
			{onRemove && (
				<button className="opacity-70 hover:opacity-100" onClick={onRemove} title="Remove">
					<X className="h-3 w-3" />
				</button>
			)}
		</span>
	);
}


