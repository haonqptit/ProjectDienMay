import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const baseURL = process.env.STOREFRONT_URL ?? 'http://127.0.0.1:3105'
test.describe.configure({ mode: 'parallel' })
const screenshots = process.env.STOREFRONT_SCREENSHOTS ?? 'artifacts/storefront'
const sizes = [
  { name: 'wide desktop', width: 1920, height: 1080 },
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
            const hero = page.locator('.homepage-hero')
            await expect(hero.getByRole('heading', { name: 'Nâng cao chất lượng cuộc sống của bạn' })).toBeVisible()
            await expect(hero.getByRole('link', { name: 'Khám phá sản phẩm' })).toHaveAttribute('href', '/san-pham')
            await expect(hero.getByRole('link', { name: 'Liên hệ tư vấn' })).toHaveAttribute('href', '/lien-he')
            const featured = page.getByRole('region', { name: 'Danh mục nổi bật' })
            await expect(featured.getByRole('listitem')).toHaveCount(4)
            if (width >= 1024) {
              const banner = await hero.boundingBox()
              expect(banner?.height).toBeGreaterThanOrEqual(680)
              expect(banner?.height).toBeLessThanOrEqual(760)
            }
            await expect(page.getByRole('heading', { name: 'Sản phẩm nổi bật' })).toBeVisible()
            await expect(page.locator('.sale-section .product-card .discount').first()).toBeVisible()
            await page.screenshot({ path: path.join(folder, 'home-viewport.png'), animations: 'disabled' })
            const menu = page.locator('.mega')
            await menu.locator('summary').click()
            await expect(menu.getByRole('link', { name: 'Tủ lạnh', exact: true })).toBeVisible()
            await page.screenshot({ path: path.join(folder, 'menu.png'), animations: 'disabled' })
            await page.keyboard.press('Escape')
            await expect(menu).not.toHaveAttribute('open', '')
            const brands = page.getByRole('region', { name: 'Thương hiệu nổi bật' })
            await expect(brands.getByRole('link')).toHaveCount(16)
            await expect(brands.locator('.brand-group:not(.brand-copy) img')).toHaveCount(14)
            await expect(brands.getByRole('button')).toBeHidden()
            await brands.screenshot({ path: path.join(folder, 'brands.png'), animations: 'disabled' })
            await page.evaluate(() => window.scrollTo(0, 0))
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

test('brand motion loops in both directions and supports pointer and keyboard controls', async ({ page }) => {
  await page.goto(new URL('/', baseURL).href)
  const brands = page.getByRole('region', { name: 'Thương hiệu nổi bật' })
  const tracks = brands.locator('.brand-track')
  const first = tracks.first()
  await brands.scrollIntoViewIfNeeded()
  await expect(brands).toHaveAttribute('data-on-screen', '')
  await expect.poll(() => brands.locator('img').evaluateAll(images => images.every(image => image instanceof HTMLImageElement && image.naturalWidth > 0)))
    .toBe(true)
  await expect(first).toHaveCSS('animation-play-state', 'running')
  await expect(tracks.nth(1)).toHaveCSS('animation-direction', 'reverse')
  expect(await tracks.evaluateAll(elements => elements.map(element => getComputedStyle(element).animationDuration)))
    .toEqual(['44s', '54s'])
  for (const track of await tracks.all()) {
    const seam = await track.evaluate(element => {
      const animation = element.getAnimations()[0]
      const before = animation.currentTime
      const duration = Number(animation.effect?.getTiming().duration)
      const original = element.querySelector('ul:first-child li')!
      const copy = element.querySelector('.brand-copy li')!
      const [starting, ending] = getComputedStyle(element).animationDirection === 'reverse' ? [copy, original] : [original, copy]
      animation.currentTime = 0
      const start = starting.getBoundingClientRect().left
      animation.currentTime = duration - 1
      const end = ending.getBoundingClientRect().left
      animation.currentTime = before
      return Math.abs(start - end)
    })
    expect(seam).toBeLessThan(1)
  }
  await brands.screenshot({ path: path.join(screenshots, 'marquee-desktop.png') })
  await brands.locator('.brand-marquee').first().hover()
  await expect(first).toHaveCSS('animation-play-state', 'paused')
  await brands.locator('.brand-group:not(.brand-copy) a').first().hover()
  await expect(brands.locator('.brand-group:not(.brand-copy) img').first()).toHaveCSS('transform', 'matrix(1.05, 0, 0, 1.05, 0, 0)')
  await page.mouse.move(1, 1)
  const pause = brands.getByRole('button', { name: 'Tạm dừng chuyển động' })
  await pause.click()
  await expect(first).toHaveCSS('animation-name', 'none')
  await brands.getByRole('button', { name: 'Tiếp tục chuyển động' }).click()
  await expect(first).toHaveCSS('animation-play-state', 'running')
  await pause.focus()
  await page.keyboard.press('Tab')
  const aqua = brands.getByRole('link', { name: 'Aqua', exact: true })
  await expect(aqua).toBeFocused()
  await expect(first).toHaveCSS('animation-name', 'none')
  await expect(brands.locator('.brand-copy a:not([tabindex="-1"])')).toHaveCount(0)
  const hrefs = await brands.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')))
  expect(new Set(hrefs).size).toBe(16)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/aqua$/)
  await expect(page.locator('main h1')).toHaveText('Aqua')
})

test('reveals homepage sections once and supports the product lightbox', async ({ page }) => {
  await page.goto(new URL('/', baseURL).href)
  const category = page.locator('.homepage-category-grid')
  await category.scrollIntoViewIfNeeded()
  await expect(category).toHaveAttribute('data-revealed', '')
  const entrance = () => category.locator('li').first().evaluate(element =>
    element.getAnimations().filter(animation => animation instanceof CSSAnimation && animation.animationName === 'motion-enter').length)
  await expect.poll(entrance).toBe(0)
  const product = page.locator('.product-card').first()
  await product.hover()
  await expect(product.locator('img')).toHaveCSS('scale', '1.05')
  await page.evaluate(() => window.scrollTo(0, 0))
  await category.scrollIntoViewIfNeeded()
  expect(await entrance()).toBe(0)

  await page.goto(new URL(routes.find(route => route.name === 'product')!.url, baseURL).href)
  const gallery = page.locator('.gallery')
  const thumbnail = gallery.getByRole('button', { name: 'Xem ảnh 2', exact: true })
  if (await thumbnail.count()) {
    await thumbnail.click()
    await expect(thumbnail).toHaveAttribute('aria-pressed', 'true')
  }
  const trigger = gallery.getByRole('link', { name: /Phóng to ảnh/ })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = gallery.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Đóng ảnh' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Phóng to', exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Phóng to', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('390px touch filters and brand links work with reduced motion', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
  try {
    await page.goto(new URL('/san-pham', baseURL).href)
    const toggle = page.getByRole('checkbox', { name: /Hiện bộ lọc/i })
    await expect(toggle).not.toBeChecked()
    await page.locator('.filter-toggle').tap()
    await expect(toggle).toBeChecked()
    await page.getByLabel('Mức giá').selectOption('contact')
    await page.getByRole('button', { name: 'Áp dụng' }).tap()
    const remove = page.getByRole('link', { name: 'Bỏ bộ lọc Giá liên hệ' })
    await expect(remove).toBeVisible()
    await remove.tap()
    await expect(page).toHaveURL(/\/san-pham$/)
    await page.goto(new URL('/', baseURL).href)
    const brands = page.getByRole('region', { name: 'Thương hiệu nổi bật' })
    await brands.scrollIntoViewIfNeeded()
    await expect(brands.locator('.brand-track').first()).toHaveCSS('animation-name', 'none')
    await brands.getByRole('link', { name: 'Makano', exact: true }).tap()
    await expect(page).toHaveURL(/\/makano$/)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(new URL('/', baseURL).href)
    await brands.scrollIntoViewIfNeeded()
    await expect(brands.locator('.brand-track').first()).toHaveCSS('animation-play-state', 'running')
    await expect.poll(() => brands.locator('img').evaluateAll(images => images.every(image => image instanceof HTMLImageElement && image.naturalWidth > 0)))
      .toBe(true)
    await brands.screenshot({ path: path.join(screenshots, 'marquee-mobile.png') })
    await brands.getByRole('button', { name: 'Tạm dừng chuyển động' }).tap()
    await expect(brands.locator('.brand-track').first()).toHaveCSS('animation-name', 'none')
  } finally {
    await page.close()
  }
})
