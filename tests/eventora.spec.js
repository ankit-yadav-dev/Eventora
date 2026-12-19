const { test, expect } = require('@playwright/test')
test.use({
  channel: 'chrome',
  baseURL: process.env.APP_URL || 'http://localhost:5173',
})
const id = 'a'.repeat(24)
const event = {
  _id: id,
  title: 'Test performance',
  category: 'Music',
  location: 'Pune',
  ticketPrice: 80,
  date: new Date(Date.now() + 86400000).toISOString(),
  availableSeats: 1,
  totalSeats: 2,
  description: 'Browser test only',
}
const past = {
  ...event,
  _id: 'b'.repeat(24),
  title: 'Past test',
  date: new Date(0).toISOString(),
}
const person = {
  _id: '1',
  name: 'Attendee',
  email: 'browser@example.test',
  role: 'user',
  token:
    'test.' +
    Buffer.from(
      JSON.stringify({
        id: '1',
        iss: 'eventora',
        exp: Date.now() / 1000 + 3600,
      }),
    ).toString('base64url') +
    '.fixture',
}
const errors = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errors.push(m.text())
  })
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const routes = {
      '/api/events': [event, past],
      ['/api/events/' + id]: event,
      ['/api/events/' + past._id]: past,
      '/api/auth/login': person,
      '/api/bookings/my': new URL(page.url()).pathname.startsWith('/events/')
        ? []
        : [
            {
              _id: '1',
              eventId: event,
              userId: person,
              status: 'pending',
              amount: 80,
              paymentStatus: 'not_paid',
            },
          ],
      '/api/bookings/send-otp': {},
      '/api/bookings': {},
    }
    return routes[path] ? route.fulfill({ json: routes[path] }) : route.abort()
  })
})
test.afterEach(() => expect(errors).toEqual([]))
for (const width of [360, 768, 1366])
  test('discovery and booking at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 810 })
    await page.goto('/')
    const fits = async () =>
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy()
    await expect(page.locator('article')).toHaveCount(1)
    await fits()
    await page.getByLabel('Search events').fill('performance')
    await page.getByLabel('Location').fill('pune')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await page.getByRole('button', { name: 'Music', exact: true }).click()
    await page.getByLabel('Sort by price').selectOption('low')
    await expect(page).toHaveURL(/category=Music.*sort=low/)
    await page.reload()
    await page.getByLabel('Save Test performance').click()
    await page.getByRole('link', { name: 'Saved' }).click()
    await page.reload()
    await page.getByRole('link', { name: event.title }).click()
    await page.getByText('Log in to book').click()
    await page.getByLabel('Email address').fill(person.email)
    await page.getByLabel('Password').fill('test-entry')
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(new RegExp('/events/' + id))
    await page.getByText('Send booking code').click()
    await page.getByLabel('Six-digit email code').fill('123456')
    await page.getByRole('button', { name: 'Submit request' }).click()
    await expect(page.getByText('Pending approval')).toBeVisible()
    await fits()
    await page.getByText('View bookings').click()
    await expect(page.getByText('Unpaid')).toBeVisible()
    await fits()
    await page.goto('/?date=past')
    await page.getByRole('link', { name: past.title }).click()
    await expect(page.getByText('Event ended')).toBeDisabled()
  })
test('admin creation and approval controls on phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.addInitScript((person) => {
    localStorage.setItem('token', person.token)
    localStorage.setItem(
      'userInfo',
      JSON.stringify({ ...person, role: 'admin' }),
    )
  }, person)
  await page.goto('/admin')
  await page.getByText('+ Create event').click()
  await expect(page.locator('input[type=datetime-local]')).toBeVisible()
  await expect(page.getByText('Approve unpaid')).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy()
})

test('sold out and no matching results', async ({ page }) => {
  await page.route('**/api/events/' + id, (route) =>
    route.fulfill({ json: { ...event, availableSeats: 0 } }),
  )
  await page.goto('/?q=missing')
  await page.getByRole('button', { name: 'Reset filters' }).click()
  await page.getByRole('link', { name: event.title }).click()
  await expect(page.getByText('Sold out')).toBeDisabled()
})
