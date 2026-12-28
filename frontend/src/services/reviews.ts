import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { PublicReviewPage } from '../types/review'

export async function listPublicReviews(centerId: number, page = 1): Promise<PublicReviewPage> {
  const response = await apiClient.get<ApiSuccessResponse<PublicReviewPage>>(
    `/public/centers/${centerId}/reviews`,
    { params: { page, limit: 10 } },
  )
  return response.data.data
}
