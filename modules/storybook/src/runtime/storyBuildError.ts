import { errorMessage, type StoryIssue } from './storyLanguageTypes'

export class StoryBuildError extends Error {
  constructor(readonly issues: StoryIssue[]) {
    super(issues.map(issue => issue.message).join('\n'))
  }
}

export function storyBuildIssues(cause: unknown, kind: StoryIssue['kind']): StoryIssue[] {
  return cause instanceof StoryBuildError ? cause.issues : [{ kind, message: errorMessage(cause) }]
}
