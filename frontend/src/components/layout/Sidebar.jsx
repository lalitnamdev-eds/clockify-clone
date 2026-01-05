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
		<div className="space-y-2">
			<div className="px-3 text-xs font-semibold text-muted-foreground">{title}</div>
			<nav className="space-y-1">
				{items.map(({ icon: Icon, label, to }) => (
					<NavLink
						key={label}
						to={to}
						className={({ isActive }) =>
							cn(
								"flex items-center gap-3 px-3 py-2 text-sm rounded-md hover:bg-accent hover:text-accent-foreground",
								isActive && "bg-accent text-accent-foreground"
							)
						}
					>
						<Icon className="h-4 w-4" />
						<span>{label}</span>
					</NavLink>
				))}
			</nav>
		</div>
	);
}

export default function Sidebar() {
	return (
		<aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 border-r bg-background">
			<div className="w-full p-2 py-4 space-y-4">
				<div className="px-3 flex items-center gap-2 text-sm font-semibold">
					<img src="https://fav.farm/🕒" alt="" className="h-5 w-5" />
					<span>clockify clone</span>
				</div>
				<Section title="" items={itemsTop} />
				<Section title="ANALYZE" items={itemsAnalyze} />
				<Section title="MANAGE" items={itemsManage} />
				<Section title=" " items={itemsMore} />
			</div>
		</aside>
	);
}


