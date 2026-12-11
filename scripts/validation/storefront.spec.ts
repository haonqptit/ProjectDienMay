import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const baseURL = process.env.STOREFRONT_URL ?? 'http://127.0.0.1:3105'
test.describe.configure({ mode: 'parallel' })
const screenshots = process.env.STOREFRONT_SCREENSHOTS ?? 'artifacts/storefront'
const sizes = [
  { name: 'desktop', width: 1440, height: 1000 }, { name: 'laptop', width: 1280, height: 900 },
  { name: 'tablet', width: 768, height: 1024 }, { name: 'mobile', width: 390, height: 844 },
]
const routes = [
  { name: 'home', url: '/' },
  { name: 'catalog', url: '/san-pham' },
  { name: 'category', url: '/tu-lanh' },
  { name: 'brand', url: '/aqua' },
  { name: 'promotion', url: '/flash-sale' },
  { name: 'product', url: '/tu-lanh-aqua-inverter-456-lit-multi-door-aqr-igw525em-gb' },
  { name: 'search', url: '/tim-kiem?keyword=aqua' },
  { name: 'empty', url: '/tim-kiem?keyword=qa-no-matching-product' },
  { name: 'news', url: '/tin-tuc' },
  { name: 'article', url: '/cach-lua-chon-dung-tich-tu-lanh-phu-hop-voi-so-nguoi-trong-gia-dinh' },
  { name: 'policy', url: '/chinh-sach' },
  { name: 'service', url: '/sua-chua' },
  { name: 'contact', url: '/lien-he' },
  { name: 'not-found', url: '/__qa_missing_route__' },
] as const
const listingPages = new Set(['catalog', 'category', 'brand', 'promotion', 'search', 'empty'])

for (const { name, width, height } of sizes) {
  test.describe(name + ' ' + width + 'px', () => {
    test.use({ viewport: { width, height }, hasTouch: width <= 768, reducedMotion: 'reduce' })
    test('renders public routes and captures screenshots', async ({ page }) => {
      test.setTimeout(240_000)
      const issues: string[] = []
      page.on('pageerror', error => issues.push(error.message))
      const folder = path.join(screenshots, String(width))
      await mkdir(folder, { recursive: true })
      for (const route of routes) {
        await test.step(route.name, async () => {
          const response = await page.goto(new URL(route.url, baseURL).href)
          expect(response?.status(), route.url).toBe(route.name === 'not-found' ? 404 : 200)
          await expect(page.locator('main h1')).toBeVisible()
          await expect(page.locator('footer')).toBeAttached()
          if (listingPages.has(route.name)) await expect(page.locator('.listing-results')).toBeVisible()
          await page.evaluate(async () => {
            document.querySelectorAll<HTMLImageElement>('main img, header img').forEach(image => { image.loading = 'eager' })
            await document.fonts.ready
            await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>('main img, header img')).map(image => image.decode().catch(() => {})))
          })
          const layout = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth, body: document.documentElement.scrollWidth,
          }))
          expect(layout.body, route.url + ' horizontal overflow').toBeLessThanOrEqual(layout.viewport + 1)
          await expect.poll(async () => page.evaluate(() => Array.from(document.querySelectorAll<HTMLImageElement>('main img'))
            .filter(image => !image.complete || !image.naturalWidth).length), { message: route.url + ' broken images' }).toBe(0)
          if (route.name === 'home') {
            await expect(page.getByRole('heading', { name: 'Sản phẩm nổi bật' })).toBeVisible()
            await expect(page.locator('.sale-section .product-card .discount').first()).toBeVisible()
            await page.screenshot({ path: path.join(folder, 'home-viewport.png'), animations: 'disabled' })
            const menu = page.locator('.mega')
            await menu.locator('summary').click()
            await expect(menu.getByRole('link', { name: 'Tủ lạnh', exact: true })).toBeVisible()
            await page.screenshot({ path: path.join(folder, 'menu.png'), animations: 'disabled' })
            await page.keyboard.press('Escape')
            await expect(menu).not.toHaveAttribute('open', '')
          }
          if (route.name === 'product') {
            await expect(page.locator('.gallery-stage img')).toBeVisible()
            await expect(page.locator('.product-card img').first()).toBeVisible()
          }
          await page.screenshot({ path: path.join(folder, route.name + '.png'), fullPage: true, animations: 'disabled' })
        })
      }
      expect(issues).toEqual([])
    })
  })
}

test('category menu, search, filter, pagination and product consultation links', async ({ page }) => {
  await page.goto(new URL('/', baseURL).href)
  const disclosure = page.locator('.mega')
  await disclosure.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(disclosure).toHaveAttribute('open', '')
  await expect(disclosure.getByRole('link', { name: 'Tủ lạnh', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(disclosure).not.toHaveAttribute('open', '')
  const search = page.getByRole('searchbox', { name: 'Tìm kiếm sản phẩm' })
  await search.fill('aqua')
  await search.press('Enter')
  await expect(page).toHaveURL(/\/tim-kiem\?keyword=aqua/)
  await expect(page.locator('.product-card').first()).toBeVisible()
  await page.getByLabel('Mức giá').selectOption('contact')
  await page.getByRole('button', { name: 'Áp dụng' }).click()
  await expect(page).toHaveURL(/price=contact/)
  await expect(page.locator('.product-card').first().getByText('Liên hệ')).toBeVisible()
  await page.getByRole('link', { name: 'Trang sau' }).click()
  await expect(page).toHaveURL(/p=2/)
  await page.locator('.product-card-link').first().click()
  await expect(page.locator('.detail-copy h1')).toBeVisible()
  await expect(page.locator('.detail-copy a[href^="tel:"]')).toBeVisible()
  await expect(page.locator('.detail-copy a[href^="https://zalo.me/"]')).toBeVisible()
})
