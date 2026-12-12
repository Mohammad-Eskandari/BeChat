import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { AuthDemoScreen } from './AuthDemoScreen'

async function openDemo() {
  const user = userEvent.setup()
  const { container } = render(
    <MemoryRouter>
      <AuthDemoScreen />
    </MemoryRouter>,
  )
  await user.click(screen.getByRole('button', { name: 'Open demo sign-in' }))
  return { user, container }
}

it('shows only fictional selections and reveals or hides a fixed sample without taking credentials', async () => {
  const { user, container } = await openDemo()
  expect(container.querySelector('input, textarea, form')).toBeNull()
  expect(screen.getByLabelText('Fictional identity')).toHaveValue('arman')
  await user.click(screen.getByRole('button', { name: 'Show sample password' }))
  expect(screen.getByText('BeChat-example-only')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hide sample password' }))
  expect(screen.queryByText('BeChat-example-only')).not.toBeInTheDocument()
})

it.each([
  ['error', 'Demo sign-in failed'],
  ['unauthorized', 'Unauthorized access'],
])(
  'simulates %s with no network request and allows recovery',
  async (outcome, title) => {
    const { user } = await openDemo()
    const fetch = vi.spyOn(globalThis, 'fetch')
    try {
      await user.selectOptions(screen.getByLabelText('Demo result'), outcome)
      await user.click(
        screen.getByRole('button', { name: 'Sign in with demo account' }),
      )
      expect(screen.getByRole('status')).toHaveTextContent('Simulating sign-in')
      await screen.findByRole('heading', { name: title })
      await user.click(
        screen.getByRole('button', { name: 'Back to demo sign-in' }),
      )
      expect(screen.getByLabelText('Demo result')).toHaveValue('success')
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      fetch.mockRestore()
    }
  },
)
