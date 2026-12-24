import fs from 'node:fs';
import { GITHUB_EVENT_NAME, GITHUB_EVENT_PATH, GITHUB_REPOSITORY } from './lib/config.js';
import { readJsonFile, appendSummary } from './lib/github.js';
import { handlePushOrDispatch, handleComment } from './lib/sync.js';
import { handleIssues } from './lib/issues.js';

async function main() {
  console.log(`Starting MeowProject Bot (Event: ${GITHUB_EVENT_NAME}, Repo: ${GITHUB_REPOSITORY})`);

  let eventPayload = {};
  if (GITHUB_EVENT_PATH && fs.existsSync(GITHUB_EVENT_PATH)) {
    try {
      eventPayload = readJsonFile(GITHUB_EVENT_PATH);
    } catch (_) {}
  }

  if (
    GITHUB_EVENT_NAME === 'push' ||
    GITHUB_EVENT_NAME === 'workflow_dispatch' ||
    GITHUB_EVENT_NAME === 'schedule' ||
    GITHUB_EVENT_NAME === 'discussion' ||
    GITHUB_EVENT_NAME === 'discussion_comment'
  ) {
    await handlePushOrDispatch();
  } else if (GITHUB_EVENT_NAME === 'issue_comment') {
    await handleComment();
  } else if (GITHUB_EVENT_NAME === 'issues') {
    await handleIssues(eventPayload);
  } else {
    console.log(`Event ${GITHUB_EVENT_NAME} does not require action.`);
  }
}

main().catch((err) => {
  appendSummary(`❌ Fatal error in bot execution: ${err.message}\n\`\`\`\n${err.stack}\n\`\`\``);
  process.exit(1);
});
