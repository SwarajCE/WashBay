import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    pool: 'forks',
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env['DATABASE_URL'] ?? 'mysql://washbay:washbay@localhost:3306/washbay_test',
      JWT_SECRET: 'integration-secret-with-at-least-32-characters',
      FRONTEND_URL: 'http://localhost:5173',
    },
  },
})
