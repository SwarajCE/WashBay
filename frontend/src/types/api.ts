export interface ApiResponseMeta {
  requestId: string
  timestamp: string
}

export interface ApiSuccessResponse<T> {
  success: true
  data: T
  message?: string
  meta: ApiResponseMeta
}

export interface ApiErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
  meta: ApiResponseMeta
}
