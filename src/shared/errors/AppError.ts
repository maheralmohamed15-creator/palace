export enum AppErrorKind {
  PERMISSION_DENIED = 'permission_denied',
  QUOTA_EXCEEDED = 'quota_exceeded',
  NETWORK = 'network',
  NOT_FOUND = 'not_found',
  VALIDATION = 'validation',
  AUTH = 'auth',
  INDEX_REQUIRED = 'index_required',
  UPLOAD = 'upload',
  UNKNOWN = 'unknown',
}

export class AppError extends Error {
  readonly code: string;
  readonly kind: AppErrorKind;
  readonly messageKey: string;
  readonly retryable: boolean;
  override readonly cause?: unknown;

  constructor(params: {
    code: string;
    kind: AppErrorKind;
    messageKey: string;
    retryable?: boolean;
    cause?: unknown;
    message?: string;
  }) {
    super(params.message ?? params.messageKey);
    this.name = 'AppError';
    this.code = params.code;
    this.kind = params.kind;
    this.messageKey = params.messageKey;
    this.retryable = params.retryable ?? false;
    this.cause = params.cause;
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}
