export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  timestamp: string;
}

export const successResponse = <T>(
  data: T,
  message?: string,
  meta?: ApiResponse['meta']
): ApiResponse<T> => ({
  success: true,
  data,
  message,
  meta,
  timestamp: new Date().toISOString(),
});

export const errorResponse = (
  code: string,
  message: string,
  details?: unknown
): ApiResponse => ({
  success: false,
  error: { code, message, details },
  timestamp: new Date().toISOString(),
});