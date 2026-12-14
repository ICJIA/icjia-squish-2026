import { test, expect } from '@playwright/test'
import { addFiles } from './helpers'

test.describe('keyboard, scrolling and messages', () => {
  test('shows a focus ring on the drop zone when the file picker has keyboard focus', async ({ page }) => {
    await page.goto('/')
    const input = page.getByLabel('Select images to compress')
    const zone = page.locator('div.border-dashed')
    const before = await zone.evaluate(el => getComputedStyle(el).boxShadow)

    // Tab until the invisible file input has focus, as a keyboard user would.
    for (let i = 0; i < 15 && !(await input.evaluate(el => el === document.activeElement)); i++) {
      await page.keyboard.press('Tab')
    }
    await expect(input).toBeFocused()

    const after = await zone.evaluate(el => getComputedStyle(el).boxShadow)
    expect(after).not.toBe('none')
    expect(after).not.toBe(before)
  })

  test('lets the page scroll over the preview, and zooms only with Ctrl', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 })
    await page.goto('/')
    await addFiles(page, ['photo.jpg'])
    const preview = page.locator('img[alt="Compressed"]')
    await preview.scrollIntoViewIfNeeded()
    const box = (await preview.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)

    const zoom = page.locator('.tabular-nums').filter({ hasText: /^\d+%$/ }).first()
    await expect(zoom).toHaveText('100%')

    const y = await page.evaluate(() => window.scrollY)
    await page.mouse.wheel(0, 300)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y)
    await expect(zoom).toHaveText('100%')

    // The page has scrolled, so aim at the preview again.
    const moved = (await preview.boundingBox())!
    await page.mouse.move(moved.x + moved.width / 2, moved.y + moved.height / 2)
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -100)
    await page.keyboard.up('Control')
    await expect(zoom).toHaveText('150%')
  })

  test('lists every refused file and keeps the message until it is dismissed', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Select images to compress').setInputFiles([
      { name: 'one.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') },
      { name: 'two.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') },
    ])
    const alert = page.getByRole('alert')
    await expect(alert).toContainText('one.gif')
    await expect(alert).toContainText('two.gif')

    await page.clock.install()
    await page.clock.fastForward(10_000)
    await expect(alert).toContainText('one.gif')

    await page.getByRole('button', { name: 'Dismiss messages' }).click()
    await expect(alert).toHaveText('')
  })

  test('announces when compression has finished', async ({ page }) => {
    await page.goto('/')
    await addFiles(page, ['photo.jpg'])
    await expect(page.getByRole('status').filter({ hasText: 'compressed' })).toHaveText('1 image compressed')
  })
})
