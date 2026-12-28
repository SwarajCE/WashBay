import type { Response } from 'express'

import { HttpStatus } from './http-status.js'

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

export interface ApiErrorDetails {
  code: string
  message: string
  details?: unknown
}

export interface ApiErrorResponse {
  success: false
  error: ApiErrorDetails
  meta: ApiResponseMeta
}

function createMeta(requestId: string): ApiResponseMeta {
  return {
    requestId,
    timestamp: new Date().toISOString(),
  }
}

export function createSuccessResponse<T>(
  data: T,
  requestId: string,
  message?: string,
): ApiSuccessResponse<T> {
  const response: ApiSuccessResponse<T> = {
    success: true,
    data,
    meta: createMeta(requestId),
  }

  if (message !== undefined) {
    response.message = message
  }

  return response
}

export function createErrorResponse(
  code: string,
  message: string,
  requestId: string,
  details?: unknown,
): ApiErrorResponse {
  const error: ApiErrorDetails = {
    code,
    message,
  }

  if (details !== undefined) {
    error.details = details
  }

  return {
    success: false,
    error,
    meta: createMeta(requestId),
  }
}

export function sendSuccess<T>(
  response: Response,
  data: T,
  requestId: string,
  statusCode: HttpStatus = HttpStatus.OK,
  message?: string,
): void {
  response.status(statusCode).json(createSuccessResponse(data, requestId, message))
}

export function sendCreated<T>(
  response: Response,
  data: T,
  requestId: string,
  message?: string,
): void {
  sendSuccess(response, data, requestId, HttpStatus.CREATED, message)
}

export function sendError(
  response: Response,
  statusCode: HttpStatus,
  code: string,
  message: string,
  requestId: string,
  details?: unknown,
): void {
  response.status(statusCode).json(createErrorResponse(code, message, requestId, details))
}
