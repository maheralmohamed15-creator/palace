import { AppError, AppErrorKind } from './AppError';
import { logger } from '../lib/logger';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreAuthInfo {
  userId?: string | null;
  email?: string | null;
  emailVerified?: boolean | null;
  isAnonymous?: boolean | null;
  tenantId?: string | null;
  providerInfo?: {
    providerId?: string | null;
    email?: string | null;
  }[];
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: FirestoreAuthInfo;
}

function extractFirebaseCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof (error as { code: unknown }).code === 'string') {
    return (error as { code: string }).code;
  }
  return 'unknown';
}

export function mapFirebaseError(
  error: unknown,
  context?: { operationType?: OperationType; path?: string | null; authInfo?: FirestoreAuthInfo },
): AppError {
  if (error instanceof AppError) return error;

  const code = extractFirebaseCode(error);
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (context?.operationType) {
    const errInfo: FirestoreErrorInfo = {
      error: rawMessage,
      operationType: context.operationType,
      path: context.path ?? null,
      authInfo: context.authInfo ?? {},
    };
    if (code === 'permission-denied' || rawMessage.toLowerCase().includes('missing or insufficient permissions')) {
      logger.error(`Firestore Error: ${JSON.stringify(errInfo)}`);
    }
  }

  switch (code) {
    case 'permission-denied':
      return new AppError({
        code,
        kind: AppErrorKind.PERMISSION_DENIED,
        messageKey: 'errors:permissionDenied',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'resource-exhausted':
      return new AppError({
        code,
        kind: AppErrorKind.QUOTA_EXCEEDED,
        messageKey: 'errors:quotaExceeded',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'unavailable':
    case 'deadline-exceeded':
    case 'auth/network-request-failed':
      return new AppError({
        code,
        kind: AppErrorKind.NETWORK,
        messageKey: 'errors:networkUnavailable',
        retryable: true,
        cause: error,
        message: rawMessage,
      });

    case 'failed-precondition':
      logger.error('Firestore index or precondition failed', error);
      return new AppError({
        code,
        kind: AppErrorKind.INDEX_REQUIRED,
        messageKey: 'errors:internalError',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'not-found':
      return new AppError({
        code,
        kind: AppErrorKind.NOT_FOUND,
        messageKey: 'errors:notFound',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return new AppError({
        code,
        kind: AppErrorKind.AUTH,
        messageKey: 'errors:invalidCredentials',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'auth/too-many-requests':
      return new AppError({
        code,
        kind: AppErrorKind.AUTH,
        messageKey: 'errors:tooManyRequests',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'auth/email-already-in-use':
      return new AppError({
        code,
        kind: AppErrorKind.AUTH,
        messageKey: 'errors:emailAlreadyInUse',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'auth/weak-password':
      return new AppError({
        code,
        kind: AppErrorKind.AUTH,
        messageKey: 'errors:weakPassword',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'auth/operation-not-allowed':
      return new AppError({
        code,
        kind: AppErrorKind.AUTH,
        messageKey: 'errors:authProviderDisabled',
        retryable: false,
        cause: error,
        message: rawMessage,
      });

    case 'auth/popup-closed-by-user':
      return new AppError({
        code,
        kind: AppErrorKind.AUTH,
        messageKey: 'errors:popupClosed',
        retryable: true,
        cause: error,
        message: rawMessage,
      });

    default:
      if (rawMessage.toLowerCase().includes('quota exceeded')) {
        return new AppError({
          code: 'resource-exhausted',
          kind: AppErrorKind.QUOTA_EXCEEDED,
          messageKey: 'errors:quotaExceeded',
          retryable: false,
          cause: error,
          message: rawMessage,
        });
      }
      return new AppError({
        code,
        kind: AppErrorKind.UNKNOWN,
        messageKey: 'errors:unexpected',
        retryable: true,
        cause: error,
        message: rawMessage,
      });
  }
}
