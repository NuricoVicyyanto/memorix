export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly code: 'NOT_FOUND' | 'VALIDATION' | 'CONFLICT' | 'UNKNOWN' = 'UNKNOWN',
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}
