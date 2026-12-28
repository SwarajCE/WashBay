import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import type { PublicCenter } from '../../../types/center'
import { CenterCard } from './CenterCard'

const center: PublicCenter = {
  id: 1,
  name: 'Test Wash Center',
  description: 'A fictional test center.',
  email: 'center@washbay.test',
  phone: '+91-5550-1001',
  address: '1 Test Road',
  city: 'Test City',
  state: 'Test State',
  postalCode: '100001',
  timezone: 'Asia/Kolkata',
  latitude: null,
  longitude: null,
  operatingHours: [],
  activeBayCount: 2,
  services: [],
  minimumPrice: '100.00',
}

describe('CenterCard', () => {
  it('renders public center information and a details link', () => {
    render(
      <MemoryRouter>
        <CenterCard center={center} />
      </MemoryRouter>,
    )

    expect(screen.getByText('Test Wash Center')).toBeInTheDocument()
    expect(screen.getByText('Test City, Test State')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View center' })).toHaveAttribute('href', '/centers/1')
  })
})
