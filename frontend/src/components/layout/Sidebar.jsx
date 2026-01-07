import { Clock, Calendar, BarChart3, LayoutDashboard, FolderKanban, Users, Briefcase, Tag, FileSpreadsheet, MonitorSmartphone, CalendarClock, Receipt, Plane, Activity, ShieldCheck, FileText } from "lucide-react";
import { cn } from "../../lib/utils";
import { NavLink } from "react-router-dom";

const itemsTop = [
	{ icon: Clock, label: "Time Tracker", to: "/time-tracker" },
	{ icon: Calendar, label: "Calendar", to: "/calendar" },
];

const itemsAnalyze = [
	{ icon: LayoutDashboard, label: "Dashboard", to: "/dashboard" },
	{ icon: BarChart3, label: "Reports", to: "/reports" },
];

const itemsManage = [
	{ icon: FolderKanban, label: "Projects", to: "/projects" },
	{ icon: Users, label: "Team", to: "/team" },
	{ icon: Briefcase, label: "Clients", to: "/clients" },
	{ icon: Tag, label: "Tags", to: "/tags" },
];

const itemsMore = [
	{ icon: FileSpreadsheet, label: "Timesheet", to: "/timesheet" },
	{ icon: MonitorSmartphone, label: "Kiosks", to: "/kiosks" },
	{ icon: CalendarClock, label: "Schedule", to: "/schedule" },
	{ icon: Receipt, label: "Expenses", to: "/expenses" },
	{ icon: Plane, label: "Time Off", to: "/time-off" },
	{ icon: Activity, label: "Activity", to: "/activity" },
	{ icon: ShieldCheck, label: "Approvals", to: "/approvals" },
	{ icon: FileText, label: "Invoices", to: "/invoices" },
];

function Section({ title, items }) {
	return (
		<div className="space-y-1">
			{title && (
				<div className="px-4 py-2 text-[11px] font-bold text-gray-400 tracking-wider">
					{title}
				</div>
			)}
			<nav className="space-y-0.5">
				{items.map(({ icon: Icon, label, to }) => (
					<NavLink
						key={label}
						to={to}
						className={({ isActive }) =>
							cn(
								"group flex items-center gap-3 px-4 py-2 text-sm font-medium transition-colors border-l-4 border-transparent",
								isActive
									? "bg-sky-50 text-sky-600 border-sky-600"
									: "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
							)
						}
					>
						<Icon className={cn("h-4 w-4 shrink-0 transition-colors", "group-hover:text-gray-700")} />
						<span className="truncate">{label}</span>
					</NavLink>
				))}
			</nav>
		</div>
	);
}

export default function Sidebar({ isOpen, onClose }) {
	return (
		<aside className={cn(
			"fixed inset-y-0 left-0 z-50 flex flex-col w-60 bg-white border-r transition-transform duration-300 ease-in-out md:relative md:translate-x-0 shadow-xl md:shadow-none",
			!isOpen && "-translate-x-full md:hidden"
		)}>
			<div className="flex flex-col h-full overflow-hidden">
				{/* Top Header in Sidebar (Clockify logo style) */}
				<div className="h-12 flex items-center gap-2 px-6 border-b shrink-0">
					<div className="bg-sky-500 p-1 rounded">
						<Clock className="h-4 w-4 text-white" />
					</div>
					<span className="font-bold text-gray-700 tracking-tight">CLOCKIFY</span>
				</div>

				{/* Scrollable Content */}
				<div className="flex-1 overflow-y-auto py-2 space-y-4">
					<Section title="" items={itemsTop} />
					<Section title="ANALYZE" items={itemsAnalyze} />
					<Section title="MANAGE" items={itemsManage} />
					<Section title="OTHERS" items={itemsMore} />
				</div>
			</div>
		</aside>
	);
}


