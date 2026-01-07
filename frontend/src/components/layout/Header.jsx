import { ChevronDown, ChevronsLeft, ChevronsRight, HelpCircle, Bell, Grid } from "lucide-react";

export default function Header({ toggleSidebar, isSidebarOpen }) {
	return (
		<header className="h-12 border-b bg-white flex items-center justify-between px-4 shrink-0 shadow-sm z-30">
			{/* Left side: Toggle + Workspace */}
			<div className="flex items-center gap-4">
				<button
					onClick={toggleSidebar}
					className="p-1 hover:bg-gray-100 rounded transition-colors text-gray-500"
				>
					{isSidebarOpen ? <ChevronsLeft className="h-5 w-5" /> : <ChevronsRight className="h-5 w-5" />}
				</button>

				<div className="flex items-center gap-1 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded">
					<span className="font-semibold text-gray-700 truncate max-w-[150px] sm:max-w-[250px]">
						Evercore Digital Soluti...
					</span>
					<ChevronDown className="h-4 w-4 text-gray-400" />
				</div>
			</div>

			{/* Right side: Upgrade + Icons + Profile */}
			<div className="flex items-center gap-4">
				<a href="#" className="hidden sm:block text-sm font-medium text-sky-600 hover:text-sky-700 px-3 py-1 border border-sky-600 rounded">
					UPGRADE
				</a>

				<div className="flex items-center gap-3 text-gray-400">
					<HelpCircle className="h-5 w-5 cursor-pointer hover:text-gray-600" />
					<Bell className="h-5 w-5 cursor-pointer hover:text-gray-600" />
				</div>

				<div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold border border-blue-200 cursor-pointer">
					ED
				</div>

				<Grid className="h-5 w-5 text-gray-400 cursor-pointer hover:text-gray-600" />
			</div>
		</header>
	);
}


