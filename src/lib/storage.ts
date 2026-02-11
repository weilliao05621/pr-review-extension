const TOKEN_KEY = "github_pat";

export async function saveToken(token: string): Promise<void> {
	await chrome.storage.local.set({ [TOKEN_KEY]: token });
}

export async function getToken(): Promise<string | null> {
	const result = await chrome.storage.local.get(TOKEN_KEY);
	return (result[TOKEN_KEY] as string | undefined) ?? null;
}

export async function removeToken(): Promise<void> {
	await chrome.storage.local.remove(TOKEN_KEY);
}
