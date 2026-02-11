import { useState } from "react";

interface TokenSettingsProps {
	token: string;
	onTokenChange: (token: string) => void;
}

export function TokenSettings({ token, onTokenChange }: TokenSettingsProps) {
	const [isOpen, setIsOpen] = useState(!token);
	const [inputValue, setInputValue] = useState(token);
	const [showToken, setShowToken] = useState(false);

	const handleSave = () => {
		onTokenChange(inputValue.trim());
	};

	const handleClear = () => {
		setInputValue("");
		onTokenChange("");
	};

	return (
		<div className="token-settings">
			<button type="button" className="settings-toggle" onClick={() => setIsOpen(!isOpen)}>
				Settings {isOpen ? "▲" : "▼"}
				{token && !isOpen && <span className="token-status token-saved">Token configured</span>}
			</button>

			{isOpen && (
				<div className="settings-panel">
					<label htmlFor="github-token">GitHub Personal Access Token</label>
					<div className="token-input-row">
						<input
							id="github-token"
							type={showToken ? "text" : "password"}
							value={inputValue}
							onChange={(e) => setInputValue(e.target.value)}
							placeholder="ghp_..."
						/>
						<button
							type="button"
							className="btn-icon"
							onClick={() => setShowToken(!showToken)}
							title={showToken ? "Hide" : "Show"}
						>
							{showToken ? "Hide" : "Show"}
						</button>
					</div>
					<div className="token-actions">
						<button
							type="button"
							className="btn-primary"
							onClick={handleSave}
							disabled={!inputValue.trim()}
						>
							Save
						</button>
						{token && (
							<button type="button" className="btn-danger" onClick={handleClear}>
								Clear
							</button>
						)}
					</div>
				</div>
			)}
		</div>
	);
}
