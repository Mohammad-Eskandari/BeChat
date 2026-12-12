import { expect, test } from '@playwright/test'

test('composes, reacts, replies, edits and deletes within the current session', async ({
  page,
}) => {
  await page.goto('/')
  const composer = page.getByRole('textbox', { name: 'Message', exact: true })
  const sent = page
    .getByRole('article')
    .filter({ hasText: 'A new fictional note' })
  await composer.fill('A new fictional note\nWith two lines.')
  await page.getByRole('button', { name: 'Send locally' }).click()
  await expect(sent.locator('.message-text')).toHaveText(
    /A new fictional note\nWith two lines\./,
  )
  await expect(sent.getByRole('img', { name: 'Local message' })).toBeVisible()
  await sent.getByRole('button', { name: 'Message actions' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'React with emoji ✨' })
    .click()
  await expect(
    sent.getByRole('button', { name: 'React with emoji ✨' }),
  ).toHaveAttribute('aria-pressed', 'true')

  await sent.getByRole('button', { name: 'Message actions' }).click()
  await page.getByRole('button', { name: 'Reply', exact: true }).click()
  await expect(composer).toBeFocused()
  await composer.fill('A local reply.')
  await page.getByRole('button', { name: 'Send locally' }).click()
  await expect(
    page
      .getByRole('article')
      .filter({ hasText: 'A local reply.' })
      .locator('blockquote'),
  ).toContainText('A new fictional note')

  await page
    .getByRole('article')
    .filter({ hasText: 'A local reply.' })
    .getByRole('button', { name: 'Message actions' })
    .click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(composer).toHaveValue('A local reply.')
  await composer.fill('A revised reply.')
  await page.getByRole('button', { name: 'Save edit' }).click()
  const edited = page
    .getByRole('article')
    .filter({ hasText: 'A revised reply.' })
  await expect(edited.getByText('Edited', { exact: true })).toBeVisible()
  await edited.getByRole('button', { name: 'Message actions' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Delete', exact: true })
    .click()
  await page
    .getByRole('dialog', { name: 'Delete this local message?' })
    .getByRole('button', { name: 'Delete', exact: true })
    .click()
  await expect(edited).toHaveCount(0)
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Laleh', level: 1 }),
  ).toBeVisible()
  await expect(sent).toHaveCount(0)
})

test('navigates, persists preferences and mirrors layout for Persian', async ({
  page,
  isMobile,
}) => {
  await page.goto('/chat')
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav).toBeVisible()
  const viewport = page.viewportSize()!
  const navigationBounds = await nav.boundingBox()
  expect(navigationBounds).not.toBeNull()
  if (isMobile)
    expect(navigationBounds!.y).toBeGreaterThan(viewport.height * 0.8)
  else
    await expect(
      page.getByRole('complementary', { name: 'Our Universe' }),
    ).toBeVisible()
  await nav.getByRole('link', { name: 'Calls' }).click()
  await expect(
    page.getByRole('heading', { name: 'Call history' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Video call' })).toBeDisabled()
  await nav.getByRole('link', { name: 'Settings' }).click()
  await page.getByText('Dark', { exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByLabel('Display nickname').fill('Demo name')
  await page.getByLabel('Language', { exact: true }).selectOption('fa')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa')
  await expect(
    page.getByRole('heading', { name: 'تنظیمات', level: 1 }),
  ).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('نام نمایشی', { exact: true })).toHaveValue(
    'Demo name',
  )
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'دنیای ما' })
    .click()
  await expect(
    page.getByRole('heading', { name: /Demo name/, level: 2 }),
  ).toBeVisible()
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'گفت‌وگو' })
    .click()
  const partner = page.getByRole('heading', { name: 'لاله', level: 1 })
  await expect(partner).toBeVisible()
  const header = page.locator('.chat-header')
  expect((await partner.boundingBox())!.x).toBeGreaterThan(
    (await header.boundingBox())!.x + (await header.boundingBox())!.width / 2,
  )
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(viewport.width)
  await expect(page.getByRole('textbox', { name: 'پیام' })).toBeInViewport()
})

test('updates fictional relationship dates and plays a local heartbeat', async ({
  page,
}) => {
  await page.goto('/universe')
  await page.getByRole('button', { name: 'Edit dates' }).click()
  await page.getByLabel('Together since').fill('2020-02-29')
  await page.getByLabel('Next meeting date').fill('2099-12-31')
  await page.getByRole('button', { name: 'Save dates' }).click()
  await page.getByRole('button', { name: 'Try a heartbeat' }).click()
  await expect(page.getByText('Local heartbeat played · 1')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Edit dates' }).click()
  await expect(page.getByLabel('Together since')).toHaveValue('2020-02-29')
  await expect(page.getByLabel('Next meeting date')).toHaveValue('2099-12-31')
})

test('keeps composition usable at 320px with system theme and reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', '')
  const composer = page.getByRole('textbox', { name: 'Message', exact: true })
  await composer.fill('A short fictional draft')
  await composer.press('End')
  await page.getByRole('button', { name: 'Add emoji', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Add emoji ✨' })
    .click()
  await expect(composer).toHaveValue('A short fictional draft✨')
  await expect(composer).toBeInViewport()
  await composer.press('Enter')
  await composer.press('Control+Enter')
  await expect(page.getByText('A short fictional draft✨')).toBeVisible()
  await expect(composer).toHaveValue('')
  expect(
    await page
      .locator('.chat-panel')
      .evaluate((element) => element.scrollWidth),
  ).toBeLessThanOrEqual(320)
})
