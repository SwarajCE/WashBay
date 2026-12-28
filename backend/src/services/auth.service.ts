import type { Role } from '@prisma/client'
import { Prisma } from '@prisma/client'
import bcrypt from 'bcrypt'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'
import { signAccessToken } from '../utils/jwt.js'
import type { LoginInput, RegistrationInput } from '../validators/auth.validator.js'

const passwordHashRounds = 12
const dummyPasswordHash = bcrypt.hashSync('DummyPassword!2026', passwordHashRounds)

export interface RegisteredUser {
  id: number
  email: string
  name: string
  phone: string | null
  role: Role
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface AuthenticatedUser {
  id: number
  email: string
  name: string
  phone: string | null
  role: Role
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface LoginResult {
  accessToken: string
  user: AuthenticatedUser
}

export async function registerUser(
  input: RegistrationInput,
  role: 'CUSTOMER' | 'CENTER_OWNER',
): Promise<RegisteredUser> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  })

  if (existingUser !== null) {
    throw new ApplicationError(
      HttpStatus.CONFLICT,
      'EMAIL_ALREADY_EXISTS',
      'An account with this email already exists.',
    )
  }

  const passwordHash = await bcrypt.hash(input.password, passwordHashRounds)

  try {
    return await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        role,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ApplicationError(
        HttpStatus.CONFLICT,
        'EMAIL_ALREADY_EXISTS',
        'An account with this email already exists.',
      )
    }

    throw error
  }
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  })

  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? dummyPasswordHash,
  )

  if (user === null || !user.isActive || !passwordMatches) {
    throw new ApplicationError(
      HttpStatus.UNAUTHORIZED,
      'INVALID_CREDENTIALS',
      'Email or password is incorrect.',
    )
  }

  const accessToken = signAccessToken({
    userId: user.id,
    role: user.role,
  })

  return {
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  }
}

export async function getAuthenticatedUser(userId: number): Promise<AuthenticatedUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (user === null || !user.isActive) {
    throw new ApplicationError(
      HttpStatus.UNAUTHORIZED,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required.',
    )
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}
