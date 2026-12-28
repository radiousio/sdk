import type { ApiErrorPayload, RadiousErrorCode, ValidationIssue } from './schemas.js';

export class RadiousApiError extends Error {
  readonly code: RadiousErrorCode;
  readonly statusCode: number;
  readonly issues?: ValidationIssue[];
  readonly requestId?: string;
  readonly details?: Record<string, unknown>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'RadiousApiError';
    this.code = payload.code;
    this.statusCode = payload.statusCode;
    this.issues = payload.issues;
    this.requestId = payload.requestId;
    this.details = payload.details;
  }
}
