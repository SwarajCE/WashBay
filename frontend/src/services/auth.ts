import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { AuthUser, LoginInput, LoginResult, RegisterInput } from '../types/auth'

export async function login(input: LoginInput): Promise<LoginResult> {
  const response = await apiClient.post<ApiSuccessResponse<LoginResult>>('/auth/login', input)
  return response.data.data
}

export async function register(
  role: 'CUSTOMER' | 'CENTER_OWNER',
  input: RegisterInput,
): Promise<AuthUser> {
  const path = role === 'CUSTOMER' ? '/auth/register/customer' : '/auth/register/center-owner'
  const response = await apiClient.post<ApiSuccessResponse<AuthUser>>(path, input)
  return response.data.data
}
