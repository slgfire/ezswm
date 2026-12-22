import { test, expect, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

// Site dashboard: translated labels, theme-aware readable numbers/warnings,
// IP tile links to the IP address page, no overflow on phones.

interface Created { id: string }

async function removeOwned(request: APIRequestContext, path: string) {
  const response = await request.delete(path)
  expect([200, 204, 404], `cleanup ${path}`).toContain(response.status())
}

// Nuxt fetches its app manifest ~1s after hydration; a following hard goto or context
// close would cancel that body read and log [NUXT_E5002]. Wait for it to complete first.
async function gotoSettled(page: Page, url: string) {
  const manifest = page.waitForResponse(r => /\/_nuxt\/builds\/meta\/[^/?]+\.json$/.test(new URL(r.url()).pathname), { timeout: 30000 })
  await page.goto(url)
  const response = await manifest
  expect(response.status(), 'app manifest status').toBe(200)
  expect(Array.isArray((await response.json() as { prerendered?: unknown }).prerendered), 'app manifest body').toBe(true)
}

async function noHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, view: window.innerWidth }))
  expect(widths.doc).toBeLessThanOrEqual(widths.view)
}

/** WCAG contrast of the element's text (or outline) color against its composited background. */
async function contrast(el: Locator, prop: 'color' | 'outlineColor' = 'color') {
  return el.evaluate((node, prop) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const px = () => Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3))
    const chain: Element[] = []
    // An offset outline sits on the parent's background, not on the element's own.
    for (let e: Element | null = prop === 'color' ? node : node.parentElement; e; e = e.parentElement) chain.unshift(e)
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1, 1)
    for (const e of chain) { ctx.fillStyle = getComputedStyle(e).backgroundColor; ctx.fillRect(0, 0, 1, 1) }
    const bg = px()
    ctx.fillStyle = getComputedStyle(node)[prop]; ctx.fillRect(0, 0, 1, 1)
    const fg = px()
    const lum = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! }
    const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a)
    return +((hi! + 0.05) / (lo! + 0.05)).toFixed(2)
  }, prop)
}

// The header language menu also saves the choice to the profile; callers answer that PUT so nothing is stored.
async function switchLanguage(page: Page, lang: 'en' | 'de') {
  await page.getByRole('button', { name: /^(Language|Sprache)$/ }).click()
  await page.getByRole('menuitem', { name: lang === 'de' ? 'Deutsch' : 'English' }).click()
}

async function checkFavoritesAndWarnings(page: Page, ids: { switchId: string, networkId: string, vlanId: string, suffix: string }) {
  // Favorites lead the two lists and carry a labelled star.
  const sw = page.getByTestId('dashboard-switch-ports').locator('li').filter({ hasText: `Dash core ${ids.suffix}` })
  await expect(sw.locator(`a[href$="/switches/${ids.switchId}"]`)).toBeVisible()
  await expect(sw.getByRole('img', { name: /^(Favorite|Favorit)$/ })).toBeVisible()
  await expect(sw).toContainText('3/24')
  const util = page.getByTestId('dashboard-ip-utilization')
  await expect(util.getByRole('link', { name: `Dash net ${ids.suffix}` })).toBeVisible()
  await expect(util.getByRole('img', { name: /^(Favorite|Favorit)$/ })).toHaveCount(1)
  await expect(util.locator('code')).toHaveText('203.0.113.0/29')
  await expect(sw).not.toContainText(/undefined|null/)
  // Links stay in the current site route (the app shows the site slug in the URL).
  const base = new URL(page.url()).pathname.replace(/\/$/, '')
  const warnings = page.getByTestId('dashboard-warnings')
  await expect(warnings.locator(`a[href="${base}/subnets/${ids.networkId}"]`)).toBeVisible()
  await expect(warnings.locator(`a[href="${base}/vlans/${ids.vlanId}"]`)).toBeVisible()
}

test('site dashboard is translated and readable in the current theme', async ({ browser, page, request }) => {
  test.setTimeout(180000) // populated checks plus 2 languages x 2 viewports for favorites/warnings
  const suffix = randomUUID().slice(0, 8)
  const vlanNumber = 3000 + Math.floor(Math.random() * 900)
  let siteId = ''
  let templateId = ''
  let switchId = ''
  let ipSwitchId = ''
  let networkId = ''
  let vlanId = ''
  const allocationIds: string[] = []
  const errors: string[] = []

  try {
    const site = await request.post('/api/sites', { data: { name: `Dash ${suffix}` } })
    expect(site.status()).toBe(201)
    siteId = (await site.json() as Created).id

    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })

    // Empty site first: welcome state with the create action for editors, no KPI tiles.
    await page.setViewportSize({ width: 1280, height: 900 })
    await gotoSettled(page, `/sites/${siteId}`)
    await expect(page.getByText(/^(Welcome to ezSWM!|Willkommen bei ezSWM!)$/)).toBeVisible({ timeout: 30000 })
    await expect(page.locator(`a[href$="/switches/create"]`).last()).toBeVisible()
    await expect(page.getByTestId('dashboard-kpis')).toHaveCount(0)

    const tpl = await request.post('/api/layout-templates', {
      data: { name: `Dash ${suffix}`, units: [{ unit_number: 1, label: 'Front', blocks: [{ type: 'rj45', count: 24, start_index: 1, rows: 2 }] }] }
    })
    expect(tpl.status()).toBe(201)
    templateId = (await tpl.json() as Created).id

    const sw = await request.post('/api/switches', { data: { site_id: siteId, name: `Dash core ${suffix}`, role: 'core', layout_template_id: templateId } })
    expect(sw.status()).toBe(201)
    const created = await sw.json() as Created & { ports: Array<{ id: string, index: number }> }
    switchId = created.id
    // Location set, management IP left empty: only present metadata may show.
    expect((await request.put(`/api/switches/${switchId}`, { data: { is_favorite: true, location: `Rack ${suffix}` } })).ok()).toBe(true)
    // 3 up, 2 disabled, 19 down
    for (const p of created.ports.filter(port => port.index <= 5)) {
      const res = await request.put(`/api/switches/${switchId}/ports/${p.id}`, { data: { status: p.index <= 3 ? 'up' : 'disabled' } })
      expect(res.ok(), `port ${p.index}`).toBe(true)
    }

    // One fully used /29 (high usage warning) and one VLAN without subnet (orphan warning).
    const net = await request.post('/api/networks', { data: { site_id: siteId, name: `Dash net ${suffix}`, subnet: '203.0.113.0/29' } })
    expect(net.status()).toBe(201)
    networkId = (await net.json() as Created).id
    expect((await request.put(`/api/networks/${networkId}`, { data: { is_favorite: true } })).ok()).toBe(true)
    for (let i = 1; i <= 6; i++) {
      const res = await request.post(`/api/networks/${networkId}/allocations`, { data: { ip_address: `203.0.113.${i}`, hostname: `dash-${i}`, device_type: 'server' } })
      expect(res.status()).toBe(201)
      allocationIds.push((await res.json() as Created).id)
    }
    const vlan = await request.post('/api/vlans', { data: { site_id: siteId, vlan_id: vlanNumber, name: `Dash orphan ${suffix}` } })
    expect(vlan.status()).toBe(201)
    vlanId = (await vlan.json() as Created).id

    const language = (await (await request.get('/api/auth/me')).json() as { language?: string }).language
    const de = language === 'de'
    const T = de
      ? { ip: 'IP-Zuweisungen', up: 'Aktiv', down: 'Inaktiv', disabled: 'Deaktiviert', high: `Dash net ${suffix}: 100 % belegt`, dup: 'Doppelte IP: 192.0.2.99', orphan: `VLAN ${vlanNumber} Dash orphan ${suffix} hat kein Subnetz`, hint: 'Weitere Subnetze anlegen, um die Auslastung zu verfolgen' }
      : { ip: 'IP Allocations', up: 'Up', down: 'Down', disabled: 'Disabled', high: `Dash net ${suffix}: 100% used`, dup: 'Duplicate IP: 192.0.2.99', orphan: `VLAN ${vlanNumber} Dash orphan ${suffix} has no subnet`, hint: 'Add more subnets to track utilization' }

    // The API rejects duplicate IPs, so only this UI branch gets one injected value.
    await page.context().route('**/api/dashboard/stats**', async (route) => {
      const response = await route.fetch()
      const json = await response.json() as { duplicateIps: string[] }
      await route.fulfill({ response, json: { ...json, duplicateIps: ['192.0.2.99'] } })
    })

    await gotoSettled(page, `/sites/${siteId}`)
    const switchRow = page.getByTestId('dashboard-switch-ports').locator('li')
    await expect(switchRow).toContainText('3/24', { timeout: 30000 })
    await expect(page.getByTestId('dashboard-kpi-switches')).toContainText(de ? '3 von 24 Ports aktiv' : '3 of 24 ports up')
    await expect(page.getByTestId('dashboard-kpi-subnets')).toContainText(de ? '1 über 80 %' : '1 above 80%')
    await expect(page.getByTestId('dashboard-kpi-vlans')).toContainText(de ? '1 ohne Subnetz' : '1 without subnet')
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    test.info().annotations.push({ type: 'theme', description: dark ? 'dark' : 'light' }, { type: 'language', description: de ? 'de' : 'en' })

    const ipTile = page.getByTestId('dashboard-kpi-ip-allocations')
    await expect(ipTile).toContainText(T.ip)
    await expect(ipTile).toContainText(de ? 'von 6 Adressen' : 'of 6 addresses')
    await expect(page.getByTestId('dashboard-actions').locator('a')).toHaveCount(2)
    await expect(ipTile).toHaveAttribute('href', new RegExp(`/sites/[^/]+/ip-addresses$`))
    for (const text of [T.up, T.down, T.disabled, T.high, T.dup, T.orphan, T.hint]) await expect(page.getByText(text, { exact: true })).toBeVisible()
    await expect(page.getByText('Core', { exact: true })).toBeVisible()
    await checkFavoritesAndWarnings(page, { switchId, networkId, vlanId, suffix })
    // A duplicate IP has no single owning entity, so it stays plain text.
    await expect(page.locator('a', { hasText: '192.0.2.99' })).toHaveCount(0)
    if (de) for (const english of ['IP Allocations', 'utilization', 'Duplicate IP', 'Orphan VLAN']) await expect(page.getByText(english)).toHaveCount(0)

    const readable: Array<[string, Locator]> = [
      ['port usage', switchRow.getByText(/3\/24/)],
      ['tile detail', ipTile.getByTestId('dashboard-kpi-detail')],
      ['IP tile number', ipTile.getByTestId('dashboard-kpi-value')],
      ['up label', page.getByText(T.up, { exact: true })],
      ['high usage warning', page.getByText(T.high, { exact: true })],
      ['duplicate warning', page.getByText(T.dup, { exact: true })],
      ['orphan warning', page.getByText(T.orphan, { exact: true })],
      ['usage percent', page.getByText('100%', { exact: true }).first()]
    ]
    readable.push(['switch count', page.getByTestId('dashboard-kpi-switches').getByTestId('dashboard-kpi-value')])
    const ratios: Record<string, number> = {}
    for (const [name, el] of readable) {
      ratios[name] = await contrast(el)
      expect(ratios[name], `${name} contrast (${dark ? 'dark' : 'light'})`).toBeGreaterThanOrEqual(4.5)
    }
    console.log(`Dashboard contrast ${de ? 'de' : 'en'}/${dark ? 'dark' : 'light'}: ${JSON.stringify(ratios)}`)

    // Desktop hierarchy: four KPI tiles in one row; the wider port usage beside IP utilization.
    const tiles = page.getByTestId('dashboard-kpis').locator('a')
    await expect(tiles).toHaveCount(4)
    const tileTops = await Promise.all((await tiles.all()).map(async tile => Math.round((await tile.boundingBox())!.y)))
    expect(new Set(tileTops).size, 'KPI tiles share one row').toBe(1)
    const portCard = (await page.getByTestId('dashboard-switch-ports').boundingBox())!
    const utilCard = (await page.getByTestId('dashboard-ip-utilization').boundingBox())!
    expect(Math.abs(portCard.y - utilCard.y), 'port usage beside IP utilization').toBeLessThanOrEqual(1)
    expect(portCard.width).toBeGreaterThan(utilCard.width)
    const warningsBox = (await page.getByTestId('dashboard-warnings').boundingBox())!
    expect(warningsBox.y, 'warnings above the KPI tiles').toBeLessThan(tileTops[0]!)
    await expect(page.getByTestId('dashboard-activity')).toBeVisible()

    // Keyboard focus on a KPI tile draws a visible outline (>= 3:1 against the page).
    await page.getByTestId('dashboard-kpi-vlans').focus()
    await page.keyboard.press('Tab')
    await expect(ipTile).toBeFocused()
    expect(await ipTile.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('solid')
    const focusRatio = await contrast(ipTile, 'outlineColor')
    console.log(`Dashboard KPI focus outline ${dark ? 'dark' : 'light'}: ${focusRatio}`)
    expect(focusRatio, 'KPI focus outline contrast').toBeGreaterThanOrEqual(3)
    await page.screenshot({ path: `${test.info().outputDir}/dashboard-1280-focus.png` })
    await page.keyboard.press('Shift+Tab')

    await noHorizontalOverflow(page)
    await page.screenshot({ path: `${test.info().outputDir}/dashboard-1280.png`, fullPage: true })

    const touch = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, storageState: await page.context().storageState() })
    try {
      const touchPage = await touch.newPage()
      touchPage.on('pageerror', e => errors.push(e.message))
      touchPage.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
      for (const width of [390, 320]) {
        await touchPage.setViewportSize({ width, height: 844 })
        await gotoSettled(touchPage, `/sites/${siteId}`)
        await expect(touchPage.getByTestId('dashboard-switch-ports')).toContainText('3/24', { timeout: 30000 })
        expect(await touchPage.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(dark)
        await expect(touchPage.getByText(T.high, { exact: true })).toBeVisible()
        // Phones: KPI tiles form a 2-column grid inside the viewport.
        const phoneTiles = await touchPage.getByTestId('dashboard-kpis').locator('a').all()
        expect(phoneTiles).toHaveLength(4)
        const lefts = new Set<number>()
        for (const tile of phoneTiles) {
          const b = (await tile.boundingBox())!
          lefts.add(Math.round(b.x))
          expect(b.x + b.width, `KPI tile inside ${width}px`).toBeLessThanOrEqual(width)
          expect(b.height, 'KPI tile touch height').toBeGreaterThanOrEqual(44)
          // Long German labels wrap instead of being cut off (touch has no hover title).
          const label = tile.getByTestId('dashboard-kpi-label')
          const fit = await label.evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth, overflow: getComputedStyle(el).textOverflow, height: el.getBoundingClientRect().height, line: parseFloat(getComputedStyle(el).lineHeight) }))
          // At most two whole-word lines (no orphaned letters such as "Zuweisunge" / "n").
          expect(fit.height, `KPI label lines at ${width}px`).toBeLessThanOrEqual(2 * fit.line + 1)
          expect(fit.scroll, `KPI label fits at ${width}px`).toBeLessThanOrEqual(fit.client + 1)
          expect(fit.overflow).not.toBe('ellipsis')
          const lb = (await label.boundingBox())!
          expect(lb.x + lb.width, 'KPI label inside tile').toBeLessThanOrEqual(b.x + b.width + 1)
        }
        expect(lefts.size, `KPI columns at ${width}px`).toBe(2)
        await expect(touchPage.getByTestId('dashboard-kpi-ip-allocations').getByTestId('dashboard-kpi-label')).toHaveText(T.ip)
        await noHorizontalOverflow(touchPage)
        await touchPage.screenshot({ path: `${test.info().outputDir}/dashboard-${width}.png`, fullPage: true })
      }
    } finally {
      await touch.close()
    }

    // Second favorite with a long name and no ports, to check wrapping on phones.
    const longName = `Dash distribution aggregation ${suffix}`
    const longLocation = `Building North, Floor 3, Server Room B, Rack 14 ${suffix}`
    const ipSw = await request.post('/api/switches', { data: { site_id: siteId, name: longName, role: 'access', location: longLocation, management_ip: '198.51.100.10' } })
    expect(ipSw.status()).toBe(201)
    ipSwitchId = (await ipSw.json() as Created).id
    expect((await request.put(`/api/switches/${ipSwitchId}`, { data: { is_favorite: true } })).ok()).toBe(true)

    // Favorites and warning links: both languages, both themes, desktop and phones.
    const matrix = [
      { lang: 'en', width: 1280, theme: 'dark' }, { lang: 'de', width: 1280, theme: 'light' },
      { lang: 'en', width: 390, theme: 'light' }, { lang: 'de', width: 390, theme: 'dark' },
      { lang: 'en', width: 320, theme: 'light' }, { lang: 'de', width: 320, theme: 'dark' }
    ] as const
    for (const { lang, width, theme } of matrix) {
      const ctx = await browser.newContext({ storageState: await page.context().storageState(), viewport: { width, height: 900 }, hasTouch: width < 400 })
      try {
        await ctx.route('**/api/users/*', route => route.request().method() === 'PUT' ? route.fulfill({ json: {} }) : route.fallback())
        await ctx.addInitScript(mode => localStorage.setItem('nuxt-color-mode', mode), theme)
        const tab = await ctx.newPage()
        tab.on('pageerror', e => errors.push(e.message))
        tab.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
        await gotoSettled(tab, `/sites/${siteId}`)
        await expect(tab.getByTestId('dashboard-switch-ports')).toContainText('3/24', { timeout: 30000 })
        expect(await tab.evaluate(() => document.documentElement.classList.contains('dark')), 'theme').toBe(theme === 'dark')
        if (lang !== (de ? 'de' : 'en')) await switchLanguage(tab, lang)
        const W = lang === 'de'
          ? { high: `Dash net ${suffix}: 100 % belegt`, orphan: `VLAN ${vlanNumber} Dash orphan ${suffix} hat kein Subnetz` }
          : { high: `Dash net ${suffix}: 100% used`, orphan: `VLAN ${vlanNumber} Dash orphan ${suffix} has no subnet` }
        const high = tab.getByRole('link', { name: W.high })
        const orphan = tab.getByRole('link', { name: W.orphan })
        await expect(high).toBeVisible()
        await expect(orphan).toBeVisible()
        await checkFavoritesAndWarnings(tab, { switchId, networkId, vlanId, suffix })

        const longRow = tab.getByTestId('dashboard-switch-ports').locator('li').filter({ hasText: longName })
        const longLabel = longRow.getByText(longName, { exact: true })
        // Whole name shown (wrapped, not cut off) and inside the row; this switch has no ports.
        const fit = await longLabel.evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }))
        expect(fit.scroll, `switch name fits at ${width}px`).toBeLessThanOrEqual(fit.client + 1)
        const rowBox = (await longRow.boundingBox())!
        expect(rowBox.x + rowBox.width, `switch row inside ${width}px`).toBeLessThanOrEqual(width)
        await expect(longRow.getByText(lang === 'de' ? 'Keine Ports' : 'No ports')).toBeVisible()
        for (const [name, el] of [['switch name', longLabel], ['high usage link', high], ['orphan link', orphan]] as const) {
          expect(await contrast(el), `${name} contrast (${theme})`).toBeGreaterThanOrEqual(4.5)
        }
        await noHorizontalOverflow(tab)
        const shot = `${test.info().outputDir}/dashboard-links-${lang}-${theme}-${width}`
        await tab.getByTestId('dashboard-switch-ports').scrollIntoViewIfNeeded()
        await tab.screenshot({ path: `${shot}-switches.png` })
        // The dashboard scrolls inside #main-content, so bring the warnings card into the viewport first.
        await tab.getByTestId('dashboard-warnings').scrollIntoViewIfNeeded()
        await tab.screenshot({ path: `${shot}-warnings.png` })
      } finally {
        await ctx.close()
      }
    }

    // Clicking each link opens the right entity, from this site's dashboard and from "All sites".
    for (const dashboard of [`/sites/${siteId}`, '/sites/all']) {
      const targets = [
        { link: () => page.getByTestId('dashboard-warnings').locator(`a[href$="/subnets/${networkId}"]`), url: /\/subnets\/[^/]+$/, heading: `Dash net ${suffix}` },
        { link: () => page.getByTestId('dashboard-warnings').locator(`a[href$="/vlans/${vlanId}"]`), url: /\/vlans\/[^/]+$/, heading: `Dash orphan ${suffix}` },
        { link: () => page.getByTestId('dashboard-ip-utilization').getByRole('link', { name: `Dash net ${suffix}` }), url: /\/subnets\/[^/]+$/, heading: `Dash net ${suffix}` },
        { link: () => page.getByTestId('dashboard-switch-ports').locator(`a[href$="/switches/${ipSwitchId}"]`), url: /\/switches\/[^/]+$/, heading: longName }
      ]
      for (const target of targets) {
        await gotoSettled(page, dashboard)
        await target.link().click()
        await expect(page).toHaveURL(target.url)
        // Detail pages may swap the id in the URL for the slug; the heading proves the right entity loaded.
        await expect(page.locator('#main-content h1').first()).toContainText(target.heading, { timeout: 30000 })
        console.log(`Dashboard link ${dashboard} -> ${new URL(page.url()).pathname}`)
      }
    }

    // The IP tile opens the IP address page.
    await gotoSettled(page, `/sites/${siteId}`)
    await ipTile.click()
    await expect(page).toHaveURL(/\/ip-addresses$/)

    expect(errors).toEqual([])
  } finally {
    if (networkId) {
      for (const id of allocationIds) await removeOwned(request, `/api/networks/${networkId}/allocations/${id}`)
      await removeOwned(request, `/api/networks/${networkId}`)
    }
    if (vlanId) await removeOwned(request, `/api/vlans/${vlanId}`)
    if (switchId) await removeOwned(request, `/api/switches/${switchId}`)
    if (ipSwitchId) await removeOwned(request, `/api/switches/${ipSwitchId}`)
    if (templateId) await removeOwned(request, `/api/layout-templates/${templateId}`)
    if (siteId) await removeOwned(request, `/api/sites/${siteId}`)
  }
})

test('site dashboard shows a retryable error when stats fail to load', async ({ browser, page, request }) => {
  test.setTimeout(180000) // 2 languages x 2 viewports, each with a fresh context
  const site = await request.post('/api/sites', { data: { name: `Dash err ${randomUUID().slice(0, 8)}` } })
  expect(site.status()).toBe(201)
  const siteId = (await site.json() as Created).id
  const storageState = await page.context().storageState()
  const T = {
    en: { title: 'Dashboard could not be loaded', retry: 'Try again', welcome: 'Welcome to ezSWM!' },
    de: { title: 'Dashboard konnte nicht geladen werden', retry: 'Erneut versuchen', welcome: 'Willkommen bei ezSWM!' }
  }

  try {
    for (const lang of ['en', 'de'] as const) {
      for (const width of [1280, 390]) {
        const ctx = await browser.newContext({ storageState, viewport: { width, height: 900 }, hasTouch: width < 400 })
        try {
          // The header language menu also saves the choice to the profile; answer that save here so nothing is stored.
          await ctx.route('**/api/users/*', route => route.request().method() === 'PUT' ? route.fulfill({ json: {} }) : route.fallback())
          const tab = await ctx.newPage()
          const errors: string[] = []
          let intentional = 0
          tab.on('pageerror', e => errors.push(e.message))
          tab.on('console', (m) => {
            if (m.type() !== 'error') return
            // Only the injected stats 500s are expected; anything else fails the test.
            if (m.text().includes('status of 500') && m.location().url.includes('/api/dashboard/stats')) intentional++
            else errors.push(m.text())
          })
          // Fail every stats request (ofetch retries a GET 500 once on its own) until Retry is clicked.
          let failing = true
          let retryCalls = 0
          await tab.route('**/api/dashboard/stats**', async (route) => {
            if (failing) return route.fulfill({ status: 500, json: { statusCode: 500, message: 'SECRET backend detail' } })
            retryCalls++
            return route.continue()
          })

          await gotoSettled(tab, `/sites/${siteId}`)
          if (lang === 'de') await switchLanguage(tab, 'de')
          const alert = tab.getByRole('alert').filter({ hasText: T[lang].title })
          await expect(alert).toBeVisible({ timeout: 30000 })
          const retry = alert.getByRole('button', { name: T[lang].retry })
          await expect(retry).toBeVisible()
          await expect(tab.getByText(T[lang].welcome, { exact: true })).toHaveCount(0)
          await expect(tab.locator('#main-content a[href$="/switches/create"]')).toHaveCount(0)
          await expect(tab.getByText('SECRET backend detail')).toHaveCount(0)
          await noHorizontalOverflow(tab)
          await tab.screenshot({ path: `${test.info().outputDir}/dashboard-error-${lang}-${width}.png`, fullPage: true })

          // A fast double click still sends only one retry request.
          failing = false
          await retry.dblclick()
          await expect(tab.getByText(T[lang].welcome, { exact: true })).toBeVisible({ timeout: 30000 })
          await expect(tab.getByTestId('dashboard-load-error')).toHaveCount(0)
          expect(retryCalls, 'one stats request per retry').toBe(1)
          await noHorizontalOverflow(tab)
          await tab.screenshot({ path: `${test.info().outputDir}/dashboard-retried-${lang}-${width}.png`, fullPage: true })

          test.info().annotations.push({ type: 'expected-500-console', description: `${lang}/${width}: ${intentional}` })
          expect(errors).toEqual([])
        } finally {
          await ctx.close()
        }
      }
    }
  } finally {
    await removeOwned(request, `/api/sites/${siteId}`)
  }
})

test('port usage bar draws a segment only for statuses with ports', async ({ page }) => {
  const sites = await (await page.request.get('/api/sites')).json() as { id: string }[] | { data: { id: string }[] }
  const siteId = (Array.isArray(sites) ? sites : sites.data)[0]!.id
  const row = (name: string, up: number, down: number, disabled: number) =>
    ({ id: randomUUID(), name, role: 'access', is_favorite: false, up, down, disabled, total: up + down + disabled })
  await page.route('**/api/dashboard/stats**', async (route) => {
    const response = await route.fetch()
    const json = await response.json() as { counts: object }
    await route.fulfill({ response, json: { ...json, counts: { ...json.counts, switches: 9 }, switchPorts: [
      row('idle', 0, 24, 0), row('mixed', 3, 19, 2), ...Array.from({ length: 7 }, (_, i) => row(`full-${i}`, 24, 0, 0))
    ] } })
  })
  await gotoSettled(page, `/sites/${siteId}`)
  const card = page.getByTestId('dashboard-switch-ports')
  // Eight rows, fullest first; the idle switch appears after "Show all".
  await expect(card.locator('li')).toHaveCount(8)
  await expect(card.locator('li').last().locator('[data-segment]')).toHaveCount(2)
  await expect(card.locator('li').filter({ hasText: 'idle' })).toHaveCount(0)
  await card.getByRole('button').click()
  await expect(card.locator('li')).toHaveCount(9)
  await expect(card.locator('li').last().locator('[data-segment]')).toHaveCount(0)
})

test('a warning can be hidden, stays hidden after a reload and can be shown again', async ({ page, request }) => {
  const suffix = randomUUID().slice(0, 8)
  const site = await request.post('/api/sites', { data: { name: `Dash hide ${suffix}` } })
  expect(site.status()).toBe(201)
  const siteId = (await site.json() as Created).id
  const vlanIds: string[] = []
  try {
    for (const tag of [101, 102]) {
      const vlan = await request.post('/api/vlans', { data: { site_id: siteId, vlan_id: tag, name: `Spare ${suffix}` } })
      expect(vlan.status()).toBe(201)
      vlanIds.push((await vlan.json() as Created).id)
    }
    await gotoSettled(page, `/sites/${siteId}`)
    const warnings = page.getByTestId('dashboard-warnings')
    const links = warnings.getByRole('link')
    const hiddenToggle = page.getByTestId('dashboard-hidden-warnings')
    await expect(links).toHaveCount(2, { timeout: 30000 })

    await warnings.getByRole('button', { name: /VLAN 101/ }).click()
    await expect(links).toHaveCount(1)
    await expect(hiddenToggle).toContainText('1')
    await warnings.getByRole('button', { name: /VLAN 102/ }).click()
    await expect(warnings.locator('section')).toHaveCount(0)

    await gotoSettled(page, `/sites/${siteId}`)
    await expect(hiddenToggle).toContainText('2', { timeout: 30000 })
    await expect(links).toHaveCount(0)
    // "All sites" shares the same choice.
    await gotoSettled(page, '/sites/all')
    await expect(hiddenToggle).toBeVisible({ timeout: 30000 })
    await expect(page.getByTestId('dashboard-actions')).toHaveCount(0)

    await gotoSettled(page, `/sites/${siteId}`)
    await hiddenToggle.click()
    await warnings.getByRole('button', { name: /VLAN 101/ }).click()
    await expect(warnings.locator('section').getByRole('link')).toHaveCount(1)
    await expect(hiddenToggle).toContainText('1')
  } finally {
    for (const id of vlanIds) await removeOwned(request, `/api/vlans/${id}`)
    await removeOwned(request, `/api/sites/${siteId}`)
  }
})
