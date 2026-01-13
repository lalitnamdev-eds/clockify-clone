import { useState } from "react";
import TimerPage from "./pages/Timer.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import Header from "./components/layout/Header.jsx";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { cn } from "./lib/utils";
import CalendarPage from "./pages/Calendar.jsx";
import DashboardPage from "./pages/Dashboard.jsx";
import ReportsPage from "./pages/Reports.jsx";
import ProjectsPage from "./pages/Projects.jsx";
import TeamPage from "./pages/Team.jsx";
import ClientsPage from "./pages/Clients.jsx";
import TagsPage from "./pages/Tags.jsx";
import TimesheetPage from "./pages/Timesheet.jsx";
import KiosksPage from "./pages/Kiosks.jsx";
import SchedulePage from "./pages/Schedule.jsx";
import ExpensesPage from "./pages/Expenses.jsx";
import TimeOffPage from "./pages/TimeOff.jsx";
import ActivityPage from "./pages/Activity.jsx";
import ApprovalsPage from "./pages/Approvals.jsx";
import InvoicesPage from "./pages/Invoices.jsx";
import SettingsPage from "./pages/Settings.jsx";

export default function App() {
	const [isSidebarOpen, setIsSidebarOpen] = useState(true);
	const location = useLocation();
	const isCalendar = location.pathname.startsWith("/calendar");
	const isTimerPage = location.pathname.startsWith("/time-tracker");
	const isFullHeightPage = isCalendar || isTimerPage;

	const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

	return (
		<div className="h-screen bg-gray-50 text-gray-900 flex overflow-hidden">
			{/* Mobile Backdrop Overlay */}
			{isSidebarOpen && (
				<div
					className="fixed inset-0 bg-black/50 z-40 md:hidden"
					onClick={() => setIsSidebarOpen(false)}
				/>
			)}

			<Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

			<div
				className={cn(
					"flex-1 flex min-w-0 flex-col h-full overflow-hidden transition-all duration-300 ease-in-out",
					isSidebarOpen ? "md:ml-0" : "md:ml-0"
				)}
			>
				<Header toggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
				<main
					className={cn(
						"flex-1 min-h-0",
						isFullHeightPage ? "overflow-hidden" : "overflow-y-auto p-4 pb-20"
					)}
				>
					<Routes>
						<Route path="/" element={<Navigate to="/time-tracker" replace />} />
						<Route path="/time-tracker" element={<TimerPage />} />
						<Route path="/calendar" element={<CalendarPage />} />
						<Route path="/dashboard" element={<DashboardPage />} />
						<Route path="/reports" element={<ReportsPage />} />
						<Route path="/projects" element={<ProjectsPage />} />
						<Route path="/team" element={<TeamPage />} />
						<Route path="/clients" element={<ClientsPage />} />
						<Route path="/tags" element={<TagsPage />} />
						<Route path="/timesheet" element={<TimesheetPage />} />
						<Route path="/kiosks" element={<KiosksPage />} />
						<Route path="/schedule" element={<SchedulePage />} />
						<Route path="/expenses" element={<ExpensesPage />} />
						<Route path="/time-off" element={<TimeOffPage />} />
						<Route path="/activity" element={<ActivityPage />} />
						<Route path="/approvals" element={<ApprovalsPage />} />
						<Route path="/invoices" element={<InvoicesPage />} />
						<Route path="/settings" element={<SettingsPage />} />
					</Routes>
				</main>
			</div>
		</div>
	);
}


