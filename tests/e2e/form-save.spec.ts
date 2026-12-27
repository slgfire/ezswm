import { test, expect, type APIRequestContext } from '@playwright/test'

async function e2eSite(request: APIRequestContext) {
  const response = await request.get('/api/sites')
  expect(response.ok()).toBe(true)
  const { data } = await response.json() as { data: Array<{ id: string; slug: string; name: string }> }
  const sites = data.filter(site => site.name === 'E2E Site')
  expect(sites).toHaveLength(1)
  return sites[0]!
}

test.describe('First click on Save after correcting an error', () => {
  for (const { kind, path, prepare, field, valid } of [
    { kind: 'site', path: () => '/sites/create', prepare: {}, field: 0, valid: 'Save Click Site' },
    { kind: 'subnet', path: (site: string) => `/sites/${site}/subnets/create`, prepare: { 0: 'Save Click Net' }, field: 1, valid: '10.253.90.0/24' },
    { kind: 'VLAN', path: (site: string) => `/sites/${site}/vlans/create`, prepare: { 0: '3987' }, field: 1, valid: 'Save Click VLAN' },
    { kind: 'switch', path: (site: string) => `/sites/${site}/switches/create`, prepare: {}, field: 0, valid: 'Save Click Switch' }
  ] as Array<{ kind: string; path: (site: string) => string; prepare: Record<number, string>; field: number; valid: string }>) {
    test(`saves the corrected ${kind}`, async ({ page, request }) => {
      const site = await e2eSite(request)
      // Answer the create request here: only the click is under test, nothing is stored.
      let posts = 0
      await page.route(/\/api\/(sites|networks|vlans|switches)$/, async (route) => {
        if (route.request().method() !== 'POST') return route.fallback()
        posts++
        await route.fulfill({ status: 400, json: { message: 'stopped by the test' } })
      })
      // Tall enough to show each whole form, so scrolling cannot hide the moving button.
      await page.setViewportSize({ width: 1280, height: 1800 })
      await page.goto(path(site.slug))
      await page.waitForLoadState('networkidle')
      const inputs = page.locator('main form input:not([type="color"])')
      for (const [index, value] of Object.entries(prepare)) await inputs.nth(Number(index)).fill(value)
      const save = page.locator('main form button[type="submit"]')
      await save.click()
      await expect(inputs.nth(field)).toHaveAttribute('aria-invalid', 'true')
      expect(posts).toBe(0)

      await inputs.nth(field).fill(valid)
      // Raw mouse input: locator.click() would retry on a moving button and hide the defect.
      const box = (await save.boundingBox())!
      await page.mouse.click(box.x + box.width / 2, box.y + box.height - 4, { delay: 80 })
      await expect.poll(() => posts).toBe(1)
    })
  }
})

test.describe('Renaming on a detail page opened by slug', () => {
  test('subnet stays open under its new address', async ({ page, request }) => {
    const site = await e2eSite(request)
    const name = `Rename-Net-${Date.now()}`
    const created = await request.post('/api/networks', { data: { site_id: site.id, name, subnet: '10.253.91.0/24' } })
    expect(created.status()).toBe(201)
    const network = await created.json() as { id: string; slug: string }
    try {
      await page.goto(`/sites/${site.slug}/subnets/${network.slug}`)
      await page.waitForLoadState('networkidle')
      await page.getByTitle('Edit').click()
      await page.getByRole('dialog').getByLabel('Name').fill(`${name}-new`)
      await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click()
      await page.waitForURL(url => url.pathname === `/sites/${site.slug}/subnets/${network.slug}-new`)
      await expect(page.locator('main')).toContainText(`${name}-new`)
      await expect(page.getByText('Not found')).toHaveCount(0)
    } finally {
      await request.delete(`/api/networks/${network.id}`)
    }
  })

  test('patch panel stays open under its new address', async ({ page, request }) => {
    const site = await e2eSite(request)
    const before = await (await request.get('/api/settings')).json() as { patch_panels_enabled?: boolean }
    expect((await request.put('/api/settings', { data: { patch_panels_enabled: true } })).ok()).toBe(true)
    const name = `Rename-Panel-${Date.now()}`
    let panelId = ''
    try {
      const created = await request.post('/api/patch-panels', { data: { site_id: site.id, name, port_count: 24 } })
      expect(created.status(), await created.text()).toBe(201)
      const panel = await created.json() as { id: string; slug: string }
      panelId = panel.id
      await page.goto(`/sites/${site.slug}/patch-panels/${panel.slug}`)
      await page.waitForLoadState('networkidle')
      await page.getByTitle('Edit').first().click()
      await page.getByRole('dialog').getByLabel('Name').fill(`${name}-new`)
      await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click()
      await page.waitForURL(url => url.pathname === `/sites/${site.slug}/patch-panels/${panel.slug}-new`)
      await expect(page.locator('main')).toContainText(`${name}-new`)
    } finally {
      if (panelId) await request.delete(`/api/patch-panels/${panelId}`)
      await request.put('/api/settings', { data: { patch_panels_enabled: before.patch_panels_enabled ?? false } })
    }
  })
})
