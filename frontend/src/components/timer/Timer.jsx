import { useEffect, useRef, useState } from "react";
import { timerService } from "../../services/timerService";
import { DEFAULT_WORKSPACE_ID } from "../../utils/constants";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export default function Timer() {
	const [status, setStatus] = useState("stopped");
	const [startTime, setStartTime] = useState(null);
	const [elapsed, setElapsed] = useState(0);
	const [breakDuration, setBreakDuration] = useState(0);
	const intervalRef = useRef(null);

	useEffect(() => {
		let mounted = true;
		const load = () => {
			timerService.getCurrent(DEFAULT_WORKSPACE_ID).then((res) => {
				if (!mounted) return;
				if (res?.activeEntry?.startTime) {
					setStatus("active");
					setStartTime(new Date(res.activeEntry.startTime));
					setBreakDuration(res.activeEntry.breakDuration || 0);
				} else {
					setStatus("stopped");
					setStartTime(null);
					setBreakDuration(0);
				}
			}).catch(() => { });
		};
		load();
		window.addEventListener("timer-updated", load);
		return () => {
			mounted = false;
			window.removeEventListener("timer-updated", load);
		};
	}, []);

	useEffect(() => {
		if (status === "active" && startTime) {
			intervalRef.current && clearInterval(intervalRef.current);
			intervalRef.current = setInterval(() => {
				setElapsed(Math.max(0, Math.floor((Date.now() - startTime.getTime()) / 1000) - breakDuration));
			}, 1000);
			return () => clearInterval(intervalRef.current);
		}
		setElapsed(0);
	}, [status, startTime]);

	const onStart = async () => {
		const res = await timerService.start(DEFAULT_WORKSPACE_ID, { description: "" });
		setStatus("active");
		setStartTime(new Date(res.startedAt));
	};

	const onStop = async () => {
		await timerService.stop(DEFAULT_WORKSPACE_ID);
		setStatus("stopped");
		setStartTime(null);
		setElapsed(0);
	};

	const format = (s) => {
		const hh = String(Math.floor(s / 3600)).padStart(2, "0");
		const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
		const ss = String(s % 60).padStart(2, "0");
		return `${hh}:${mm}:${ss}`;
	};

	return (
		<Card className="max-w-xl">
			<CardHeader>
				<CardTitle>Timer</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="text-4xl font-mono mb-6">{format(elapsed)}</div>
				<div className="flex gap-3">
					<Button onClick={onStart} disabled={status === "active"}>
						Start
					</Button>
					<Button variant="secondary" onClick={onStop} disabled={status !== "active"}>
						Stop
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}


