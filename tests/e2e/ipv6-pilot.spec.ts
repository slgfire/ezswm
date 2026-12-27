import { test, expect, type APIRequestContext } from '@playwright/test'

// Browser confirmation only; rules and rejected input are covered by tests/ipv6*.test.ts.
const PREFIX = '2001:db8:10::/64'
const suffix = Date.now().toString(36)
const siteName = `IPv6 Pilot ${suffix}`
const viewer = { username: `ipv6_viewer_${suffix}`, display_name: 'IPv6 Viewer', password: 'ipv6-viewer-pass-123', role: 'viewer', language: 'de' }

async function created(request: APIRequestContext, path: string, data: unknown): Promise<{ id: string, slug?: string }> {
  const res = await request.post(path, { data })
  expect(res.status(), `POST ${path}`).toBe(201)
  return await res.json() as { id: string, slug?: string }
}

test.describe('IPv6 networks', () => {
  let site: { id: string, slug?: string }
  let viewerId = ''
  let route = ''

  test.beforeAll(async ({ request }) => {
    site = await created(request, '/api/sites', { name: siteName })
    route = `/sites/${site.slug || site.id}/subnets`
    viewerId = (await created(request, '/api/users', viewer)).id
  })
  test.afterAll(async ({ request }) => {
    const { data } = await (await request.get(`/api/networks?site_id=${site.id}`)).json() as { data: Array<{ id: string }> }
    for (const n of data) await request.delete(`/api/networks/${n.id}`)
    await request.delete(`/api/sites/${site.id}`)
    await request.delete(`/api/users/${viewerId}`)
  })

  test('admin creates an IPv6 network, finds it after a reload and edits its name', async ({ page }) => {
    await page.goto(`${route}/create`)
    await page.waitForLoadState('networkidle')
    const form = page.locator('main form')
    await form.getByLabel('Name').fill('Lab v6')
    await expect(form.getByText('Gateway', { exact: true })).toBeVisible()
    await form.getByLabel('Subnet (CIDR)').fill('2001:db8:10::5/129')
    await expect(form.getByText('Gateway', { exact: true })).toHaveCount(0)
    await expect(form).toContainText('gateway and DNS servers are not recorded')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(form).toContainText('Must be a valid IPv6 prefix')

    await form.getByLabel('Subnet (CIDR)').fill('2001:DB8:10::5/64')
    // The vanishing error moves the Save button, so leave the field before clicking it.
    await form.getByLabel('Name').focus()
    await expect(form).not.toContainText('Must be a valid IPv6 prefix')
    await page.getByRole('button', { name: 'Save' }).click()
    await page.waitForURL(url => url.pathname.startsWith(route) && !url.pathname.endsWith('/create'))
    const main = page.locator('main')
    await expect(main).toContainText(PREFIX)
    await page.reload()
    await expect(main).toContainText(PREFIX)
    await expect(main).toContainText('Review the documented addresses of this IPv6 subnet.')
    // No IPv4-only controls or numbers
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0)
    await expect(main.getByRole('button', { name: 'Address map' })).toHaveCount(0)
    for (const text of ['Mask', 'Hosts', 'Broadcast', 'Free']) await expect(main.getByText(text, { exact: true })).toHaveCount(0)

    await main.getByRole('button', { name: 'Edit' }).click()
    const panel = page.getByRole('dialog')
    await expect(panel).toContainText('Prefix and VLAN of an IPv6 subnet cannot be changed.')
    await expect(panel.getByLabel('Gateway')).toHaveCount(0)
    await panel.getByLabel('Name').fill('Lab v6 renamed')
    const put = page.waitForResponse(r => r.request().method() === 'PUT')
    await panel.getByRole('button', { name: 'Save' }).click()
    const saved = await put
    expect(saved.status()).toBe(200)
    expect(Object.keys(saved.request().postDataJSON() as object)).toEqual(['name'])

    await page.goto(route)
    await expect(main).toContainText('Lab v6 renamed')
    await expect(main).toContainText(PREFIX)
  })

  test('viewer sees the network in German without create or edit controls', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
    expect((await ctx.request.post('/api/auth/login', { data: { username: viewer.username, password: viewer.password } })).ok()).toBe(true)
    const page = await ctx.newPage()
    const main = page.locator('main')
    await page.goto(route)
    await expect(main).toContainText(PREFIX)
    await expect(main.getByRole('link', { name: 'Subnetz erstellen' })).toHaveCount(0)
    await main.getByRole('link', { name: /Lab v6/ }).click()
    await expect(main).toContainText('Prüfen Sie die dokumentierten Adressen dieses IPv6-Subnetzes.')
    await expect(main).toContainText(PREFIX)
    await expect(main.getByRole('button', { name: 'Bearbeiten' })).toHaveCount(0)
    await expect(main.getByRole('button', { name: 'Löschen' })).toHaveCount(0)
    await ctx.close()
  })
})
