import { ChevronDown } from "lucide-react";
import { Badge } from "../ui/badge";

export default function Header() {
	return (
		<header className="h-14 border-b bg-background">
			<div className="h-full px-4 flex items-center justify-between">
				<div className="flex items-center gap-3">
					<Badge className="hidden sm:inline-flex">Evercore Digital Solution</Badge>
					<ChevronDown className="h-4 w-4 text-muted-foreground" />
				</div>
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<a href="#" className="hover:underline">Upgrade</a>
				</div>
			</div>
		</header>
	);
}


