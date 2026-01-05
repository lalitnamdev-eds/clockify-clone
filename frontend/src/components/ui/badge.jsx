import * as React from "react";
import { cn } from "../../lib/utils";

export function Badge({ className, children, variant = "secondary", ...props }) {
	const variants = {
		secondary: "bg-secondary text-secondary-foreground",
		outline: "border border-input text-foreground bg-transparent",
	};
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
				variants[variant] || variants.secondary,
				className
			)}
			{...props}
		>
			{children}
		</span>
	);
}


