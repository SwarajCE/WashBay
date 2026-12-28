export interface PublicReviewPage {
  averageRating: number | null
  reviewCount: number
  items: Array<{
    id: number
    rating: number
    feedback: string | null
    createdAt: string
    customerName: string
  }>
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}
