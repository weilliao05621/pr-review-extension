import { useCallback, useState } from "react";
import { useGitHubToken } from "../hooks/useGitHubToken";
import { fetchPRComments, parsePRUrl } from "../lib/github";
import { generateFilename, generateMarkdown } from "../lib/markdown";
import { type AppState, FetchPanel } from "./components/FetchPanel";
import { TokenSettings } from "./components/TokenSettings";
import "./Popup.css";

function downloadFile(content: string, filename: string) {
	const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

function Popup() {
	const { token, setToken, isLoaded } = useGitHubToken();
	const [state, setState] = useState<AppState>({ phase: "idle" });

	const handleFetch = useCallback(async () => {
		setState({ phase: "checking_tab" });
		try {
			const [tab] = await chrome.tabs.query({
				active: true,
				currentWindow: true,
			});
			const url = tab?.url ?? "";
			const prInfo = parsePRUrl(url);

			if (!prInfo) {
				setState({ phase: "not_a_pr", url });
				return;
			}
			setState({ phase: "confirm", prInfo });
		} catch {
			setState({ phase: "error", message: "Failed to read current tab." });
		}
	}, []);

	const handleConfirm = useCallback(async () => {
		if (state.phase !== "confirm") return;
		const { prInfo } = state;

		setState({ phase: "fetching", prInfo, progress: "Starting..." });
		try {
			const data = await fetchPRComments(prInfo, token, (progress) => {
				setState({ phase: "fetching", prInfo, progress });
			});
			const markdown = generateMarkdown(data);
			const filename = generateFilename(prInfo, data.prDetails);
			setState({ phase: "done", prInfo, markdown, filename });
		} catch (err) {
			const message = err instanceof Error ? err.message : "An unknown error occurred.";
			setState({ phase: "error", message });
		}
	}, [state, token]);

	const handleDownload = useCallback(() => {
		if (state.phase !== "done") return;
		downloadFile(state.markdown, state.filename);
	}, [state]);

	const handleReset = useCallback(() => {
		setState({ phase: "idle" });
	}, []);

	if (!isLoaded) return null;

	return (
		<div className="popup">
			<h1>PR Comments</h1>
			<TokenSettings token={token} onTokenChange={setToken} />
			<FetchPanel
				state={state}
				hasToken={!!token}
				onFetch={handleFetch}
				onConfirm={handleConfirm}
				onCancel={handleReset}
				onDownload={handleDownload}
				onReset={handleReset}
			/>
		</div>
	);
}

export default Popup;
