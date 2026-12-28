import type { Request, Response } from 'express'

import {
  configureCenterServicePricing,
  createCenterService,
  listCenterServices,
  updateCenterServiceDescription,
  updateCenterServiceStatus,
} from '../services/service.service.js'
import { sendCreated, sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import {
  validateCenterId,
  validateServiceCreate,
  validateServiceId,
  validateServicePricing,
  validateServiceStatus,
  validateServiceUpdate,
} from '../validators/service.validator.js'

export const listServices = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const services = await listCenterServices(centerId, true)

  sendSuccess(response, services, request.correlationId)
})

export const listOwnerServices = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const services = await listCenterServices(centerId, false)

  sendSuccess(response, services, request.correlationId)
})

export const addService = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validateServiceCreate(request.body)
  const service = await createCenterService(centerId, input)

  sendCreated(response, service, request.correlationId, 'Service created.')
})

export const updateServiceDescription = asyncHandler(
  async (request: Request, response: Response) => {
    const centerId = validateCenterId(request.params['centerId'])
    const serviceId = validateServiceId(request.params['serviceId'])
    const input = validateServiceUpdate(request.body)
    const service = await updateCenterServiceDescription(centerId, serviceId, input)

    sendSuccess(response, service, request.correlationId, undefined, 'Service updated.')
  },
)

export const updateServiceStatus = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const serviceId = validateServiceId(request.params['serviceId'])
  const input = validateServiceStatus(request.body)
  const service = await updateCenterServiceStatus(centerId, serviceId, input)

  sendSuccess(response, service, request.correlationId, undefined, 'Service status updated.')
})

export const updateServicePricing = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const serviceId = validateServiceId(request.params['serviceId'])
  const input = validateServicePricing(request.body)
  const service = await configureCenterServicePricing(centerId, serviceId, input)

  sendSuccess(response, service, request.correlationId, undefined, 'Service pricing updated.')
})
