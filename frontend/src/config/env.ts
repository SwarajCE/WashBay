import { z } from 'zod'

const environmentSchema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:5000/api/v1'),
})

const rawApiUrl: unknown = import.meta.env['VITE_API_URL']

export const env = environmentSchema.parse({
  VITE_API_URL: rawApiUrl,
})
