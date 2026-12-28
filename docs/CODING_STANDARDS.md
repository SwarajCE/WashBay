# WashBay Coding Standards

These standards apply to both the frontend and backend. They are intentionally practical for a
student portfolio project and should be followed before adding application features.

## TypeScript

- Use strict TypeScript in every package.
- Do not use `any`. Use `unknown` for untrusted values, then narrow or validate them.
- Use type-only imports for types.
- Prefer inferred types for local values when inference is clear.
- Define explicit types for public APIs, component props, service inputs, and function return values
  when inference is not self-explanatory.
- Avoid type assertions. Prefer Zod parsing, type guards, discriminated unions, and exhaustive
  checks.
- Use `readonly` for values that should not be mutated.
- Enable `noUncheckedIndexedAccess`; always handle possibly missing array or object entries.

## Formatting

- Prettier is the only formatter.
- The root `.prettierrc.json` is shared by frontend and backend.
- Run `npm run format` to rewrite files and `npm run format:check` to verify formatting.
- Do not add package-specific formatting rules unless a documented technical limitation requires
  them.
- Use LF line endings, two-space indentation, single quotes, no semicolons, and a 100-character
  print width.

## ESLint

- ESLint flat configuration is used in both packages.
- Run `npm run lint` with zero warnings.
- Use type-aware `typescript-eslint` rules.
- `@typescript-eslint/no-explicit-any` is an error.
- Unsafe `any` flow is blocked by the `no-unsafe-*` rules.
- `consistent-type-imports` is required.
- `simple-import-sort` enforces import and export organization.
- React Hooks rules and React Refresh rules apply to frontend TypeScript/TSX.
- Do not disable rules to hide a type or design problem. A narrowly scoped exception requires a
  short comment explaining why it is necessary.

## Naming conventions

- React components and TypeScript type-like declarations: `PascalCase`.
- Functions, variables, parameters, and object fields: `camelCase`.
- Constants whose values are process environment keys: `UPPER_SNAKE_CASE`.
- Enum members: `UPPER_CASE`.
- Files:
  - React components: `PascalCase.tsx`.
  - Utilities, configuration, hooks, and services: `kebab-case.ts`.
  - Test files: same base name with `.test.ts` or `.test.tsx`.
- API resources and route segments: plural nouns and `kebab-case`.
- Prisma models: singular `PascalCase`; fields: `camelCase`.
- Environment variables: `UPPER_SNAKE_CASE`.

Use descriptive domain names. Avoid abbreviations unless they are established, such as `API`,
`URL`, or `JWT`.

## Import organization

`eslint-plugin-simple-import-sort` orders imports. Keep imports in these logical groups:

1. Node.js built-ins.
2. External packages.
3. Internal application modules.
4. Parent, sibling, and index imports.

Use type-only imports for types:

```ts
import type { User } from './types'
```

Do not use barrel files merely to hide a poor module structure. Prefer direct imports from the
module that owns the symbol.

## Frontend structure

- Keep route composition in `src/app`.
- Keep API functions in `src/api`.
- Keep environment and other application configuration in `src/config`.
- Keep reusable UI in `src/components`.
- Keep domain-specific pages and components in `src/features`.
- Keep shared hooks and pure utilities in `src/hooks` and `src/lib`.

Reusable components should:

- Have a small, explicit props interface.
- Own presentation only.
- Avoid API calls and global state.
- Use semantic HTML and accessible labels.
- Be independently testable.

Feature components may compose reusable components and call feature hooks. Do not copy the same
form, feedback, or layout markup across several features.

## Backend structure

- Keep Express setup in `app.ts` and process startup in `server.ts`.
- Keep configuration in `src/config`.
- Keep route modules, services, schemas, and controllers in `src/modules`.
- Keep shared middleware in `src/middleware`.
- Keep domain errors in `src/errors`.
- Keep reusable pure helpers in `src/utils`.

Controllers should only parse the request, call a service, and return the response. Business rules,
authorization decisions, and database transactions belong to services.

## API configuration

- Frontend API access must go through `src/api/client.ts`.
- The Axios client uses `VITE_API_URL` from the validated frontend environment configuration.
- Do not create a second Axios instance or hardcode API URLs in components.
- Backend routes use the `/api` prefix and a consistent JSON error shape.
- Do not log request bodies, tokens, passwords, or secrets.

## Environment variables

- Copy `.env.example` to `.env` for local development.
- Never commit `.env` files or real credentials.
- Frontend environment variables are validated in `src/config/env.ts`.
- Backend environment variables are validated in `src/config/env.ts`.
- Add every new environment variable to the appropriate `.env.example`.
- Use Zod defaults only for safe development values. Secrets must always be required.
- Use `JWT_SECRET` values of at least 32 characters in local development and stronger generated
  values in deployment.

## Reusable code and abstractions

- Extract a reusable component or helper only when the same behavior is used by two or more
  places or when a clear boundary improves correctness.
- Avoid speculative abstractions and generic utilities that hide domain behavior.
- Prefer a small module with an explicit API over a large shared "common" folder.
- Keep database queries in backend services and API calls in frontend API modules.

## Validation and errors

- Validate all external input with Zod.
- Frontend validation improves UX; backend validation remains authoritative.
- Use `unknown` for caught errors and narrow them before reading properties.
- Centralize HTTP error mapping in backend middleware.
- Return stable error codes and user-safe messages.
- Do not expose stack traces, database errors, passwords, or token values.

## Verification commands

Run the following in both `frontend/` and `backend/`:

```powershell
npm run format:check
npm run lint
npm run typecheck
npm run build
```

Use `npm run lint:fix` only for deterministic fixes, then review the diff.
