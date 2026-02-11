import { useCallback, useEffect, useState } from "react";
import { getToken, removeToken, saveToken } from "../lib/storage";

export function useGitHubToken() {
	const [token, setTokenState] = useState("");
	const [isLoaded, setIsLoaded] = useState(false);

	useEffect(() => {
		getToken().then((saved) => {
			if (saved) setTokenState(saved);
			setIsLoaded(true);
		});
	}, []);

	const setToken = useCallback((newToken: string) => {
		setTokenState(newToken);
		if (newToken) {
			saveToken(newToken);
		} else {
			removeToken();
		}
	}, []);

	return { token, setToken, isLoaded };
}
