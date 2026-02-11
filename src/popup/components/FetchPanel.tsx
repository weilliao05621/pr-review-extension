import type { PRInfo } from "../../lib/github";

export type AppState =
	| { phase: "idle" }
	| { phase: "checking_tab" }
	| { phase: "not_a_pr"; url: string }
	| { phase: "confirm"; prInfo: PRInfo }
	| { phase: "fetching"; prInfo: PRInfo; progress: string }
	| { phase: "error"; message: string }
	| { phase: "done"; prInfo: PRInfo; markdown: string; filename: string };

interface FetchPanelProps {
	state: AppState;
	hasToken: boolean;
	onFetch: () => void;
	onConfirm: () => void;
	onCancel: () => void;
	onDownload: () => void;
	onReset: () => void;
}

export function FetchPanel({
	state,
	hasToken,
	onFetch,
	onConfirm,
	onCancel,
	onDownload,
	onReset,
}: FetchPanelProps) {
	switch (state.phase) {
		case "idle":
			return (
				<div className="fetch-panel">
					<button type="button" className="btn-primary btn-large" onClick={onFetch} disabled={!hasToken}>
						Fetch PR Comments
					</button>
					{!hasToken && <p className="hint">Configure your GitHub token in Settings first.</p>}
				</div>
			);

		case "checking_tab":
			return (
				<div className="fetch-panel">
					<p className="status">Checking current tab...</p>
				</div>
			);

		case "not_a_pr":
			return (
				<div className="fetch-panel">
					<p className="status error">Current tab is not a GitHub PR page.</p>
					<button type="button" className="btn-secondary" onClick={onReset}>
						OK
					</button>
				</div>
			);

		case "confirm":
			return (
				<div className="fetch-panel">
					<p className="pr-info">
						<strong>
							{state.prInfo.owner}/{state.prInfo.repo}
						</strong>{" "}
						#{state.prInfo.pullNumber}
					</p>
					<p className="status">Fetch all comments from this PR?</p>
					<div className="confirm-actions">
						<button type="button" className="btn-primary" onClick={onConfirm}>
							Yes, fetch
						</button>
						<button type="button" className="btn-secondary" onClick={onCancel}>
							Cancel
						</button>
					</div>
				</div>
			);

		case "fetching":
			return (
				<div className="fetch-panel">
					<p className="pr-info">
						<strong>
							{state.prInfo.owner}/{state.prInfo.repo}
						</strong>{" "}
						#{state.prInfo.pullNumber}
					</p>
					<p className="status loading">{state.progress}</p>
				</div>
			);

		case "error":
			return (
				<div className="fetch-panel">
					<p className="status error">{state.message}</p>
					<button type="button" className="btn-secondary" onClick={onReset}>
						Try again
					</button>
				</div>
			);

		case "done":
			return (
				<div className="fetch-panel">
					<p className="pr-info">
						<strong>
							{state.prInfo.owner}/{state.prInfo.repo}
						</strong>{" "}
						#{state.prInfo.pullNumber}
					</p>
					<p className="status success">Comments ready!</p>
					<button type="button" className="btn-primary btn-large" onClick={onDownload}>
						Download Markdown
					</button>
					<button type="button" className="btn-secondary" onClick={onReset}>
						Reset
					</button>
				</div>
			);
	}
}
