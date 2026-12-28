import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { TextInput } from '../../../components/ui/TextInput'
import { useAuth } from '../../../hooks/useAuth'
import { useToast } from '../../../hooks/useToast'
import type { LoginInput } from '../../../types/auth'
import { getApiErrorMessage } from '../../../utils/api-errors'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

export function LoginForm() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (input: LoginInput) => {
    try {
      await login(input)
      showToast('Welcome back to WashBay.', 'success')
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
      className="space-y-5"
    >
      <FormField
        label="Email address"
        htmlFor="email"
        {...(errors.email?.message === undefined ? {} : { error: errors.email.message })}
      >
        <TextInput
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          hasError={errors.email !== undefined}
          {...register('email')}
        />
      </FormField>
      <FormField
        label="Password"
        htmlFor="password"
        {...(errors.password?.message === undefined ? {} : { error: errors.password.message })}
      >
        <TextInput
          id="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          hasError={errors.password !== undefined}
          {...register('password')}
        />
      </FormField>
      <Button type="submit" isLoading={isSubmitting} className="w-full">
        Sign in
      </Button>
    </form>
  )
}
