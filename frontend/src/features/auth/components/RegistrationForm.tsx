import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { TextInput } from '../../../components/ui/TextInput'
import { useAuth } from '../../../hooks/useAuth'
import { useToast } from '../../../hooks/useToast'
import type { RegisterInput } from '../../../types/auth'
import { getApiErrorMessage } from '../../../utils/api-errors'

const registrationSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[a-z]/, 'Add a lowercase letter.')
      .regex(/[A-Z]/, 'Add an uppercase letter.')
      .regex(/[0-9]/, 'Add a number.')
      .regex(/[^A-Za-z0-9]/, 'Add a special character.'),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'Passwords must match.',
    path: ['confirmPassword'],
  })

type RegistrationFormInput = RegisterInput & {
  confirmPassword: string
}

interface RegistrationFormProps {
  role: 'CUSTOMER' | 'CENTER_OWNER'
}

export function RegistrationForm({ role }: RegistrationFormProps) {
  const { register: registerAccount } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationFormInput>({
    resolver: zodResolver(registrationSchema),
  })

  const onSubmit = async (input: RegistrationFormInput) => {
    try {
      await registerAccount(role, {
        name: input.name,
        email: input.email,
        password: input.password,
      })
      showToast('Account created. Sign in to continue.', 'success')
      void navigate('/login')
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
        label="Full name"
        htmlFor="register-name"
        {...(errors.name?.message === undefined ? {} : { error: errors.name.message })}
      >
        <TextInput
          id="register-name"
          autoComplete="name"
          hasError={errors.name !== undefined}
          {...register('name')}
        />
      </FormField>
      <FormField
        label="Email address"
        htmlFor="register-email"
        {...(errors.email?.message === undefined ? {} : { error: errors.email.message })}
      >
        <TextInput
          id="register-email"
          type="email"
          autoComplete="email"
          hasError={errors.email !== undefined}
          {...register('email')}
        />
      </FormField>
      <FormField
        label="Password"
        htmlFor="register-password"
        {...(errors.password?.message === undefined ? {} : { error: errors.password.message })}
      >
        <TextInput
          id="register-password"
          type="password"
          autoComplete="new-password"
          hasError={errors.password !== undefined}
          {...register('password')}
        />
      </FormField>
      <FormField
        label="Confirm password"
        htmlFor="register-confirm-password"
        {...(errors.confirmPassword?.message === undefined
          ? {}
          : { error: errors.confirmPassword.message })}
      >
        <TextInput
          id="register-confirm-password"
          type="password"
          autoComplete="new-password"
          hasError={errors.confirmPassword !== undefined}
          {...register('confirmPassword')}
        />
      </FormField>
      <Button type="submit" isLoading={isSubmitting} className="w-full">
        Create account
      </Button>
    </form>
  )
}
