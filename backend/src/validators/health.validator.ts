import type { Request } from 'express'

export function validateHealthRequest(request: Request): void {
  void request
  // Health requests have no input. This module provides the validation boundary
  // for future health-query parameters.
}
