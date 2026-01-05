import { useEffect, useState } from "react";
import { settingsService } from "../services/settingsService";
import { DEFAULT_WORKSPACE_ID } from "../utils/constants";
import { Button } from "../components/ui/button";

export default function SettingsPage() {
	const [loading, setLoading] = useState(true);
	const [flags, setFlags] = useState({ requireProject: false, requireTag: false, requireDescription: false });
	const [saved, setSaved] = useState(false);

	useEffect(() => {
		settingsService.get(DEFAULT_WORKSPACE_ID).then((res) => {
			setFlags({
				requireProject: !!res.requireProject,
				requireTag: !!res.requireTag,
				requireDescription: !!res.requireDescription,
			});
		}).finally(() => setLoading(false));
	}, []);

	const save = async () => {
		await settingsService.update(DEFAULT_WORKSPACE_ID, flags);
		setSaved(true);
		setTimeout(() => setSaved(false), 2000);
	};

	if (loading) return <div className="text-sm text-muted-foreground">Loading...</div>;

	return (
		<div className="space-y-4">
			<h2 className="text-lg font-semibold">Workspace Settings</h2>
			<div className="space-y-3">
				<label className="flex items-center gap-2">
					<input type="checkbox" checked={flags.requireProject} onChange={(e) => setFlags({ ...flags, requireProject: e.target.checked })} />
					<span>Require project on time entries</span>
				</label>
				<label className="flex items-center gap-2">
					<input type="checkbox" checked={flags.requireTag} onChange={(e) => setFlags({ ...flags, requireTag: e.target.checked })} />
					<span>Require at least one tag</span>
				</label>
				<label className="flex items-center gap-2">
					<input type="checkbox" checked={flags.requireDescription} onChange={(e) => setFlags({ ...flags, requireDescription: e.target.checked })} />
					<span>Require description</span>
				</label>
			</div>
			<div className="flex items-center gap-3">
				<Button onClick={save}>Save</Button>
				{saved && <span className="text-sm text-emerald-600">Saved</span>}
			</div>
		</div>
	);
}


