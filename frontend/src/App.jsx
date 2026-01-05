import { useState } from "react";
import TimerPage from "./pages/Timer.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import Header from "./components/layout/Header.jsx";
import { Routes, Route, Navigate } from "react-router-dom";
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
	const [page] = useState("timer");
	return (
		<div className="min-h-screen bg-gray-50 text-gray-900 flex">
			<Sidebar />
			<div className="flex-1 flex min-w-0 flex-col">
				<Header />
				<main className="p-4">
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


