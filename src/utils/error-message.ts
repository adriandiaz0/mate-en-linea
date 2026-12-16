interface ValidationIssue {
  message?: unknown
}

const getValidationMessage = (error: unknown): string | null => {
  if (typeof error !== 'object' || error === null || !('issues' in error)) return null
  const issues = (error as { issues?: unknown }).issues
  if (!Array.isArray(issues) || !issues.length) return null
  const firstIssue = issues[0] as ValidationIssue
  return typeof firstIssue?.message === 'string' ? firstIssue.message : null
}

export const getErrorMessage = (error: unknown, fallback: string): string =>
  getValidationMessage(error) ?? (error instanceof Error ? error.message : fallback)
