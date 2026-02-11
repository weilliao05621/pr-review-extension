import type { CommentThread, IssueComment, PRCommentData, PRDetails, PRInfo } from "./github";

function formatTimestamp(iso: string): string {
	const date = new Date(iso);
	return date.toLocaleString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		timeZoneName: "short",
	});
}

function formatIssueComment(comment: IssueComment): string {
	return [
		`> **@${comment.user.login}** — ${formatTimestamp(comment.created_at)}`,
		">",
		...comment.body.split("\n").map((line) => `> ${line}`),
	].join("\n");
}

function formatThread(thread: CommentThread): string {
	const lines: string[] = [];
	const lineInfo = thread.line != null ? ` (line ${thread.line})` : " (outdated)";

	lines.push(`#### Thread${lineInfo}`);
	lines.push("");

	if (thread.rootComment.diff_hunk) {
		const hunkLines = thread.rootComment.diff_hunk.split("\n");
		const contextLines = hunkLines.slice(-5);
		lines.push("```diff");
		lines.push(...contextLines);
		lines.push("```");
		lines.push("");
	}

	lines.push(
		`**@${thread.rootComment.user.login}** — ${formatTimestamp(thread.rootComment.created_at)}`,
	);
	lines.push("");
	lines.push(thread.rootComment.body);

	for (const reply of thread.replies) {
		lines.push("");
		lines.push(`> **@${reply.user.login}** — ${formatTimestamp(reply.created_at)}`);
		lines.push(">");
		lines.push(...reply.body.split("\n").map((line) => `> ${line}`));
	}

	return lines.join("\n");
}

export function generateMarkdown(data: PRCommentData): string {
	const { prDetails, prInfo, issueComments, commentThreads } = data;
	const lines: string[] = [];

	lines.push(`# ${prDetails.title}`);
	lines.push("");
	lines.push(`**Repository:** ${prInfo.owner}/${prInfo.repo}`);
	lines.push(`**PR:** #${prInfo.pullNumber}`);
	lines.push(`**Author:** @${prDetails.user.login}`);
	lines.push(`**State:** ${prDetails.state}`);
	lines.push(`**Created:** ${formatTimestamp(prDetails.created_at)}`);
	lines.push(`**URL:** ${prDetails.html_url}`);
	lines.push("");

	if (prDetails.body?.trim()) {
		lines.push("## Description");
		lines.push("");
		lines.push(prDetails.body.trim());
		lines.push("");
	}

	if (issueComments.length > 0) {
		lines.push("---");
		lines.push("");
		lines.push("## Conversation Comments");
		lines.push("");
		for (const comment of issueComments) {
			lines.push(formatIssueComment(comment));
			lines.push("");
		}
	}

	if (commentThreads.length > 0) {
		lines.push("---");
		lines.push("");
		lines.push("## Review Comments");
		lines.push("");

		const threadsByFile = new Map<string, CommentThread[]>();
		for (const thread of commentThreads) {
			const existing = threadsByFile.get(thread.filePath) ?? [];
			existing.push(thread);
			threadsByFile.set(thread.filePath, existing);
		}

		for (const [filePath, threads] of threadsByFile) {
			lines.push(`### \`${filePath}\``);
			lines.push("");
			for (const thread of threads) {
				lines.push(formatThread(thread));
				lines.push("");
			}
		}
	}

	lines.push("---");
	lines.push("");
	lines.push(
		`*Generated on ${new Date().toISOString()} — ${issueComments.length} conversation comment(s), ${commentThreads.length} review thread(s)*`,
	);

	return lines.join("\n");
}

export function generateFilename(prInfo: PRInfo, prDetails: PRDetails): string {
	const sanitizedTitle = prDetails.title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")
		.slice(0, 50);
	return `${prInfo.owner}-${prInfo.repo}-pr${prInfo.pullNumber}-${sanitizedTitle}.md`;
}
