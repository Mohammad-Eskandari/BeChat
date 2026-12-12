import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { defaultPreferences } from '../data/fixtures'
import { App } from './App'
import { useSettings } from './stores'

beforeEach(() => {
  useSettings.setState({
    ready: true,
    preferences: defaultPreferences,
    storageError: false,
  })
})

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

it('opens chat by default and navigates to all sections', async () => {
  const user = userEvent.setup()
  renderApp()
  expect(screen.getByRole('heading', { name: 'Laleh', level: 1 })).toBeVisible()
  const nav = within(
    screen.getByRole('navigation', { name: 'Main navigation' }),
  )
  expect(nav.getByRole('link', { name: 'Chat' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  for (const section of ['Our Universe', 'Calls', 'Settings']) {
    await user.click(nav.getByRole('link', { name: section }))
    expect(
      screen.getByRole('heading', { name: section, level: 1 }),
    ).toBeVisible()
  }
})

it('switches theme and updates document language and direction', async () => {
  const user = userEvent.setup()
  renderApp('/settings')
  await user.click(screen.getByRole('radio', { name: 'Dark' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  await user.selectOptions(screen.getByLabelText('Language'), 'fa')
  expect(
    screen.getByRole('heading', { name: 'تنظیمات', level: 1 }),
  ).toBeVisible()
  expect(document.documentElement).toHaveAttribute('lang', 'fa')
  expect(document.documentElement).toHaveAttribute('dir', 'rtl')
  await user.selectOptions(screen.getByLabelText('زبان'), 'en')
  expect(document.documentElement).toHaveAttribute('dir', 'ltr')
})

it('provides a recovery link for unknown addresses', async () => {
  const user = userEvent.setup()
  renderApp('/unknown')
  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Back to chat' }))
  expect(screen.getByRole('heading', { name: 'Laleh', level: 1 })).toBeVisible()
})
