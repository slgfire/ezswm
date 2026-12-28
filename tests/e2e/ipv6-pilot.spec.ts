import { test, expect, type APIRequestContext, type Page } from '@playwright/test'

// Browser confirmation only; rules and rejected input are covered by tests/ipv6*.test.ts.
const PREFIX = '2001:db8:10::/64'
const suffix = Date.now().toString(36)
const siteName = `IPv6 Pilot ${suffix}`
const viewer = { username: `ipv6_viewer_${suffix}`, display_name: 'IPv6 Viewer', password: 'ipv6-viewer-pass-123', role: 'viewer', language: 'de' }
const germanAdmin = { ...viewer, username: `ipv6_admin_${suffix}`, display_name: 'IPv6 Admin', role: 'admin' }

async function created(request: APIRequestContext, path: string, data: unknown): Promise<{ id: string, slug?: string }> {
  const res = await request.post(path, { data })
  expect(res.status(), `POST ${path}`).toBe(201)
  return await res.json() as { id: string, slug?: string }
}

test.describe('IPv6 networks', () => {
  // Later cases use the records of earlier ones.
  test.describe.configure({ mode: 'serial' })
  let site: { id: string, slug?: string }
  let viewerId = ''
  let germanAdminId = ''
  let route = ''

  test.beforeAll(async ({ request }) => {
    site = await created(request, '/api/sites', { name: siteName })
    route = `/sites/${site.slug || site.id}/subnets`
    viewerId = (await created(request, '/api/users', viewer)).id
    germanAdminId = (await created(request, '/api/users', germanAdmin)).id
  })
  test.afterAll(async ({ request }) => {
    const { data } = await (await request.get(`/api/networks?site_id=${site.id}`)).json() as { data: Array<{ id: string }> }
    for (const n of data) await request.delete(`/api/networks/${n.id}`)
    await request.delete(`/api/sites/${site.id}`)
    await request.delete(`/api/users/${viewerId}`)
    await request.delete(`/api/users/${germanAdminId}`)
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

  test('admin adds addresses on the subnet page and edits only their details', async ({ page, request }) => {
    const { data } = await (await request.get(`/api/networks?site_id=${site.id}`)).json() as { data: Array<{ slug: string, subnet: string }> }
    await page.goto(`${route}/${data.find(n => n.subnet === PREFIX)!.slug}`)
    await page.waitForLoadState('networkidle')
    const main = page.locator('main')
    await main.getByRole('button', { name: 'Add', exact: true }).click()
    const panel = page.getByRole('dialog')
    const address = panel.getByLabel('IP Address')
    // Nothing is suggested, and a range cannot be chosen.
    await expect(address).toHaveValue('')
    await expect(panel.getByRole('button', { name: /range/i })).toHaveCount(0)
    await address.fill('2001:0DB8:10::0010')
    await panel.getByLabel('Hostname').fill('pilot-host')
    await panel.getByRole('button', { name: 'Add', exact: true }).last().click()
    await expect(panel).toHaveCount(0)
    await page.reload()
    await expect(main.getByText('2001:db8:10::10', { exact: true })).toHaveCount(1)

    await main.getByText('pilot-host', { exact: true }).click()
    await expect(panel.getByLabel('IP Address')).toBeDisabled()
    await panel.getByLabel('Hostname').fill('pilot-host-2')
    const put = page.waitForResponse(r => r.request().method() === 'PUT')
    await panel.getByRole('button', { name: 'Save' }).click()
    const saved = await put
    expect(saved.status()).toBe(200)
    expect(Object.keys(saved.request().postDataJSON() as object)).toEqual(['hostname', 'status'])
    await expect(main).toContainText('pilot-host-2')
  })

  test('deleting an address from its panel closes the panel as well', async ({ page, request }) => {
    const { data } = await (await request.get(`/api/networks?site_id=${site.id}`)).json() as { data: Array<{ id: string, slug: string, subnet: string }> }
    const network = data.find(n => n.subnet === PREFIX)!
    await created(request, `/api/networks/${network.id}/allocations`, { ip_address: '2001:db8:10::dead', hostname: 'pilot-gone' })
    await page.goto(`${route}/${network.slug}`)
    await page.waitForLoadState('networkidle')
    await page.locator('main').getByText('pilot-gone', { exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(page.locator('main').getByText('pilot-gone', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('a long prefix stays inside its card on a phone', async ({ page, request }) => {
    const long = '2001:db8:abcd:1234:5678:9abc:def0:0/112'
    const network = await created(request, '/api/networks', { site_id: site.id, name: 'Long prefix', subnet: long })
    try {
      await page.setViewportSize({ width: 390, height: 844 })
      for (const path of [route, `${route}/${network.slug || network.id}`]) {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        const prefix = page.locator('main').getByText(long, { exact: true })
        const [text, card] = await prefix.evaluate(el => [el, el.closest('.list-container')!].map(e => e.getBoundingClientRect().right))
        expect(text, `right edge on ${path}`).toBeLessThanOrEqual(card!)
      }
    } finally {
      expect((await request.delete(`/api/networks/${network.id}`)).status()).toBe(204)
    }
  })

  test('a long address leaves delete and close usable in the phone panel', async ({ page, request }) => {
    const network = await created(request, '/api/networks', { site_id: site.id, name: 'Long address', subnet: '2001:db8:abcd:1234:5678:9abc:def0:0/112' })
    try {
      await created(request, `/api/networks/${network.id}/allocations`, { ip_address: '2001:db8:abcd:1234:5678:9abc:def0:ffee', hostname: 'pilot-long-host.example.org' })
      await page.setViewportSize({ width: 390, height: 844 })
      for (const path of [`${route}/${network.slug || network.id}`, route.replace(/subnets$/, 'ip-addresses')]) {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        await page.locator('main').getByText('pilot-long-host.example.org', { exact: true }).click()
        const panel = page.getByRole('dialog')
        const remove = panel.getByRole('button', { name: 'Delete', exact: true })
        const close = panel.getByRole('button', { name: 'Close', exact: true })
        // Horizontal gaps do not depend on the opening animation.
        await expect.poll(async () => {
          const [title, bin, cross] = await Promise.all([panel.getByRole('heading').boundingBox(), remove.boundingBox(), close.boundingBox()])
          return title!.x + title!.width <= bin!.x && bin!.x + bin!.width <= cross!.x
        }, { message: `title, delete and close side by side on ${path}` }).toBe(true)
      }
    } finally {
      expect((await request.delete(`/api/networks/${network.id}`)).status()).toBe(204)
    }
  })

  test('admin adds an address on the site-wide page without losing the chosen network', async ({ page, request }) => {
    await created(request, '/api/networks', { site_id: site.id, name: 'Lab v4', subnet: '192.0.2.0/24' })
    await page.goto(route.replace('/subnets', '/ip-addresses'))
    await page.waitForLoadState('networkidle')
    await page.locator('main').getByRole('button', { name: /add/i }).first().click()
    const panel = page.getByRole('dialog')
    const network = panel.getByRole('combobox').first()
    const address = panel.getByLabel('IP Address')
    // The subnet of an IPv6 address is never guessed; the form says so.
    await address.fill('2001:db8:10::20')
    await expect(panel.getByText('Choose the IPv6 subnet for this address.')).toBeVisible()
    await network.click()
    await page.getByRole('option', { name: /Lab v6/ }).click()
    await expect(panel.getByText('Choose the IPv6 subnet for this address.')).toHaveCount(0)
    // An address of another network does not replace the explicit choice.
    await address.fill('192.0.2.10')
    await expect(network).toContainText('Lab v6')
    await address.fill('2001:db8:10::20')
    await expect(network).toContainText('Lab v6')
    await panel.getByLabel('Hostname').fill('site-wide')
    await panel.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(panel).toHaveCount(0)
    // The entry can be edited even if the list of subnets could not be loaded.
    const networkList = (url: URL) => url.pathname === '/api/networks'
    await page.route(networkList, r => r.fulfill({ status: 500, json: {} }))
    await page.reload()
    const table = page.getByTestId('ip-address-table')
    await expect(table).toContainText('2001:db8:10::20')

    await table.getByText('site-wide', { exact: true }).click()
    await expect(panel.getByLabel('IP Address')).toBeDisabled()
    await panel.getByLabel('Description').fill('edited')
    const put = page.waitForResponse(r => r.request().method() === 'PUT')
    await panel.getByRole('button', { name: 'Save' }).click()
    const saved = await put
    expect(saved.status()).toBe(200)
    expect(Object.keys(saved.request().postDataJSON() as object)).toEqual(['hostname', 'description', 'status'])
    await page.unroute(networkList)
    await page.reload()
    await page.waitForLoadState('networkidle')

    // IPv4 still finds its network from the typed address.
    await expect(panel).toHaveCount(0)
    await page.locator('main').getByRole('button', { name: /add/i }).first().click()
    await address.fill('192.0.2.10')
    await expect(network).toContainText('Lab v4')
  })

  test('the switch port panel offers no IPv6 addresses', async ({ page, request }) => {
    const vlan = await created(request, '/api/vlans', { site_id: site.id, vlan_id: 66, name: 'Dual', color: '#2244AA' })
    const four = await created(request, '/api/networks', { site_id: site.id, name: 'Dual v4', subnet: '198.51.100.0/24', vlan_id: vlan.id })
    const six = await created(request, '/api/networks', { site_id: site.id, name: 'Dual v6', subnet: '2001:db8:66::/64', vlan_id: vlan.id })
    await created(request, `/api/networks/${four.id}/allocations`, { ip_address: '198.51.100.5', hostname: 'dual-four' })
    await created(request, `/api/networks/${six.id}/allocations`, { ip_address: '2001:db8:66::5', hostname: 'dual-six' })
    const template = await created(request, '/api/layout-templates', { name: `IPv6 ${suffix}`, units: [{ unit_number: 1, blocks: [{ type: 'rj45', count: 4, start_index: 1, rows: 1 }] }] })
    const sw = await created(request, '/api/switches', { site_id: site.id, name: 'Dual switch', layout_template_id: template.id })
    try {
      const { ports } = await (await request.get(`/api/switches/${sw.id}`)).json() as { ports: Array<{ id: string }> }
      const linked = await request.put(`/api/switches/${sw.id}/ports/${ports[0]!.id}`, { data: { status: 'up', port_mode: 'access', access_vlan: 66 } })
      expect(linked.ok(), await linked.text()).toBe(true)
      await page.goto(`/sites/${site.slug}/switches/${sw.slug}`)
      await page.waitForLoadState('networkidle')
      await page.locator('main').getByRole('button', { name: /: up/ }).first().click()
      const panel = page.getByRole('dialog')
      await panel.getByRole('button', { name: 'Device', exact: true }).click()
      await panel.getByLabel('Device', { exact: true }).click()
      await expect(page.getByRole('option', { name: /dual-four/ })).toBeVisible()
      await expect(page.getByRole('option', { name: /dual-six/ })).toHaveCount(0)
    } finally {
      await request.delete(`/api/switches/${sw.id}`)
      await request.delete(`/api/layout-templates/${template.id}`)
    }
  })

  const REJECTED = {
    en: { add: 'Add', address: 'IP Address', outside: 'The address is outside this subnet.', family: 'IPv4 addresses belong in IPv4 subnets, IPv6 addresses in IPv6 subnets.' },
    de: { add: 'Hinzufügen', address: 'IP-Adresse', outside: 'Die Adresse liegt außerhalb dieses Subnetzes.', family: 'IPv4-Adressen gehören in IPv4-Subnetze, IPv6-Adressen in IPv6-Subnetze.' }
  }
  async function expectRejected(page: Page, request: APIRequestContext, text: typeof REJECTED.en) {
    const { data } = await (await request.get(`/api/networks?site_id=${site.id}`)).json() as { data: Array<{ id: string, slug: string, subnet: string }> }
    const network = data.find(n => n.subnet === PREFIX)!
    const stored = async () => (await request.get(`/api/networks/${network.id}/allocations`)).json()
    const before = await stored()
    const panel = page.getByRole('dialog')
    const main = page.locator('main')
    const submit = async (ip: string, message: string) => {
      await panel.getByLabel(text.address).fill(ip)
      await panel.getByRole('button', { name: text.add, exact: true }).last().click()
      await expect(panel.getByText(message, { exact: true })).toBeVisible()
    }

    await page.goto(`${route}/${network.slug}`)
    await page.waitForLoadState('networkidle')
    await main.getByRole('button', { name: text.add, exact: true }).click()
    await submit('2001:db8:11::1', text.outside)
    await submit('192.0.2.77', text.family)

    await page.goto(route.replace('/subnets', '/ip-addresses'))
    await page.waitForLoadState('networkidle')
    await main.getByRole('button', { name: new RegExp(text.add, 'i') }).first().click()
    await panel.getByRole('combobox').first().click()
    await page.getByRole('option', { name: /Lab v6/ }).click()
    await submit('2001:db8:11::1', text.outside)
    await submit('192.0.2.77', text.family)

    expect(await stored()).toEqual(before)
  }

  test('rejected addresses name the reason in English and are not saved', async ({ page, request }) => {
    await expectRejected(page, request, REJECTED.en)
  })

  test('rejected addresses name the reason in German and are not saved', async ({ browser, baseURL, request }) => {
    const ctx = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } })
    expect((await ctx.request.post('/api/auth/login', { data: { username: germanAdmin.username, password: germanAdmin.password } })).ok()).toBe(true)
    await expectRejected(await ctx.newPage(), request, REJECTED.de)
    await ctx.close()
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
    await expect(main).toContainText('2001:db8:10::10')
    await expect(main.getByRole('button', { name: 'Hinzufügen', exact: true })).toHaveCount(0)
    await ctx.close()
  })
})
