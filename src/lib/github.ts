export interface PRInfo {
	owner: string;
	repo: string;
	pullNumber: number;
}

export interface PRDetails {
	title: string;
	body: string | null;
	user: { login: string };
	html_url: string;
	created_at: string;
	state: string;
}

export interface IssueComment {
	id: number;
	user: { login: string };
	body: string;
	created_at: string;
	html_url: string;
}

export interface ReviewComment {
	id: number;
	user: { login: string };
	body: string;
	created_at: string;
	html_url: string;
	path: string;
	line: number | null;
	original_line: number | null;
	diff_hunk: string;
	in_reply_to_id?: number;
	side: string;
}

export interface CommentThread {
	rootComment: ReviewComment;
	replies: ReviewComment[];
	filePath: string;
	line: number | null;
}

export interface PRCommentData {
	prDetails: PRDetails;
	prInfo: PRInfo;
	issueComments: IssueComment[];
	commentThreads: CommentThread[];
}

export function parsePRUrl(url: string): PRInfo | null {
	const match = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
	if (!match) return null;
	return {
		owner: match[1],
		repo: match[2],
		pullNumber: Number.parseInt(match[3], 10),
	};
}

const GITHUB_API_BASE = "https://api.github.com";

async function githubFetch<T>(path: string, token: string): Promise<T> {
	const response = await fetch(`${GITHUB_API_BASE}${path}`, {
		headers: {
			Authorization: `Bearer ${token}`,
			Accept: "application/vnd.github.v3+json",
			"X-GitHub-Api-Version": "2022-11-28",
		},
	});

	if (!response.ok) {
		if (response.status === 401) {
			throw new Error("Invalid or expired GitHub token.");
		}
		if (response.status === 403) {
			const remaining = response.headers.get("X-RateLimit-Remaining");
			if (remaining === "0") {
				const resetTime = response.headers.get("X-RateLimit-Reset");
				const resetDate = resetTime ? new Date(Number(resetTime) * 1000) : null;
				throw new Error(
					`Rate limit exceeded. Resets at ${resetDate?.toLocaleTimeString() ?? "unknown"}.`,
				);
			}
			throw new Error("Access forbidden. Token may lack the 'repo' scope.");
		}
		if (response.status === 404) {
			throw new Error("PR not found. Ensure your token has access to this repository.");
		}
		throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
	}

	return response.json() as Promise<T>;
}

async function githubFetchAllPages<T>(
	path: string,
	token: string,
	onProgress?: (page: number) => void,
): Promise<T[]> {
	const allItems: T[] = [];
	let page = 1;
	const perPage = 100;

	for (;;) {
		onProgress?.(page);
		const separator = path.includes("?") ? "&" : "?";
		const items = await githubFetch<T[]>(
			`${path}${separator}per_page=${perPage}&page=${page}`,
			token,
		);
		allItems.push(...items);
		if (items.length < perPage) break;
		page++;
	}

	return allItems;
}

function buildThreads(reviewComments: ReviewComment[]): CommentThread[] {
	const rootComments: ReviewComment[] = [];
	const repliesByParentId = new Map<number, ReviewComment[]>();

	for (const comment of reviewComments) {
		if (comment.in_reply_to_id) {
			const replies = repliesByParentId.get(comment.in_reply_to_id) ?? [];
			replies.push(comment);
			repliesByParentId.set(comment.in_reply_to_id, replies);
		} else {
			rootComments.push(comment);
		}
	}

	const threads: CommentThread[] = rootComments.map((root) => ({
		rootComment: root,
		replies: (repliesByParentId.get(root.id) ?? []).sort(
			(a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
		),
		filePath: root.path,
		line: root.line ?? root.original_line,
	}));

	threads.sort((a, b) => {
		const pathCompare = a.filePath.localeCompare(b.filePath);
		if (pathCompare !== 0) return pathCompare;
		return (a.line ?? 0) - (b.line ?? 0);
	});

	return threads;
}

export async function fetchPRComments(
	prInfo: PRInfo,
	token: string,
	onProgress: (status: string) => void,
): Promise<PRCommentData> {
	const { owner, repo, pullNumber } = prInfo;

	onProgress("Fetching PR details...");
	const prDetails = await githubFetch<PRDetails>(
		`/repos/${owner}/${repo}/pulls/${pullNumber}`,
		token,
	);

	onProgress("Fetching conversation comments...");
	const issueComments = await githubFetchAllPages<IssueComment>(
		`/repos/${owner}/${repo}/issues/${pullNumber}/comments`,
		token,
		(page) => onProgress(`Fetching conversation comments (page ${page})...`),
	);

	onProgress("Fetching review comments...");
	const reviewComments = await githubFetchAllPages<ReviewComment>(
		`/repos/${owner}/${repo}/pulls/${pullNumber}/comments`,
		token,
		(page) => onProgress(`Fetching review comments (page ${page})...`),
	);

	onProgress("Organizing threads...");
	const commentThreads = buildThreads(reviewComments);

	return { prDetails, prInfo, issueComments, commentThreads };
}
