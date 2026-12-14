import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ImageCompressor from '~/components/ImageCompressor.vue'
import { useImageCompression } from '~/composables/useImageCompression'
import { mockPngFile, mockJpgFile, createMockBlob } from '../../fixtures/mock-files'
import { mockCanvasToBlob, createMockImage, mockImageConstructor } from '../../helpers/canvas-mock'
import { flushPromises } from '../../helpers/component-utils'

// Get references to the mocked functions from the global mock (defined in test/setup.ts)
const { compressImage: mockCompressImage, formatSize: mockFormatSize, getSavings: mockGetSavings, getFileExtension: mockGetFileExtension, validateFile: mockValidateFile } = useImageCompression()

const stubs = {
  UIcon: true,
  USlider: true,
  LazyComparisonSlider: true,
  QualityIndicator: true,
  NuxtLink: true,
}

describe('ImageCompressor', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Set up default mock implementations
    mockCompressImage.mockResolvedValue({
      blob: createMockBlob(800, 'image/jpeg'),
      url: 'blob:compressed-url',
      format: 'image/jpeg',
    })

    mockFormatSize.mockImplementation((bytes: number) => `${bytes} B`)
    mockGetSavings.mockImplementation((original: number, compressed: number) =>
      Math.round(((original - compressed) / original) * 100),
    )
    mockGetFileExtension.mockImplementation((format: string) =>
      format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg',
    )

    // Mock canvas and image
    const mockImg = createMockImage()
    mockImageConstructor(mockImg)
    mockCanvasToBlob(createMockBlob(800, 'image/jpeg'))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('component rendering', () => {
    it('should render header with title', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      expect(wrapper.text()).toContain('Squish')
    })

    it('should render file upload area', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      expect(wrapper.text()).toContain('Drop images here')
      expect(wrapper.find('input[type="file"]').exists()).toBe(true)
    })

    it('should accept PNG, JPG, WebP, AVIF and HEIC files', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const input = wrapper.find('input[type="file"]')
      expect(input.attributes('accept')).toBe('image/png,image/jpeg,image/webp,image/avif,image/heic,image/heif,.heic,.heif')
      expect(input.attributes('multiple')).toBeDefined()
    })

    it('should render quality slider with default value of 75', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      expect(wrapper.text()).toContain('75%')
    })

    it('should render GitHub link', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const githubLink = wrapper.find('a[href="https://github.com/ICJIA/icjia-squish-2026"]')
      expect(githubLink.exists()).toBe(true)
    })
  })

  describe('file upload via click', () => {
    it('should process file when selected via input', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockJpgFile()
      const input = wrapper.find('input[type="file"]')

      Object.defineProperty(input.element, 'files', {
        value: [file],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      expect(mockCompressImage).toHaveBeenCalledWith(file, 75, 'original', { maxDimension: 0 })
    })
  })

  describe('drag and drop', () => {
    it('should handle drag over event', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const dropZone = wrapper.find('[class*="border-dashed"]')
      await dropZone.trigger('dragover')
      expect(wrapper.text()).toContain('Release to squish')
    })

    it('should handle drag leave event', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const dropZone = wrapper.find('[class*="border-dashed"]')
      await dropZone.trigger('dragover')
      expect(wrapper.text()).toContain('Release to squish')

      await dropZone.trigger('dragleave')
      expect(wrapper.text()).toContain('Drop images here')
    })

    it('should process files on drop', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockJpgFile()
      const dropZone = wrapper.find('[class*="border-dashed"]')

      await dropZone.trigger('drop', { dataTransfer: { files: [file] } })
      await flushPromises()

      expect(mockCompressImage).toHaveBeenCalledWith(file, 75, 'original', { maxDimension: 0 })
    })
  })

  describe('image state management', () => {
    it('should add image to images array on upload', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockJpgFile('photo.jpg')
      const input = wrapper.find('input[type="file"]')

      Object.defineProperty(input.element, 'files', {
        value: [file],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      expect(wrapper.vm.images).toHaveLength(1)
      expect(wrapper.vm.images[0].originalFile).toStrictEqual(file)
    })

    it('should set first uploaded image as selected', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockJpgFile()
      const input = wrapper.find('input[type="file"]')

      Object.defineProperty(input.element, 'files', {
        value: [file],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      expect(wrapper.vm.selectedImageId).toBeTruthy()
      expect(wrapper.vm.selectedImage).toBeTruthy()
    })

    it('should handle multiple file uploads', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const files = [mockJpgFile('photo1.jpg'), mockPngFile('photo2.png')]
      const input = wrapper.find('input[type="file"]')

      Object.defineProperty(input.element, 'files', {
        value: files,
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      expect(wrapper.vm.images).toHaveLength(2)
      expect(mockCompressImage).toHaveBeenCalledTimes(2)
    })
  })

  describe('compression', () => {
    it('should show compressing state during compression', async () => {
      let resolveCompression: (value: any) => void
      mockCompressImage.mockReturnValue(
        new Promise((resolve) => {
          resolveCompression = resolve
        }),
      )

      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockJpgFile()
      const input = wrapper.find('input[type="file"]')

      Object.defineProperty(input.element, 'files', {
        value: [file],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      expect(wrapper.text()).toContain('Compressing...')

      resolveCompression!({
        blob: createMockBlob(800, 'image/jpeg'),
        url: 'blob:compressed-url',
        format: 'image/jpeg',
      })

      await flushPromises()

      expect(wrapper.text()).not.toContain('Compressing...')
    })

    it('should handle compression failure with error message', async () => {
      mockCompressImage.mockRejectedValue(new Error('Compression failed'))

      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockJpgFile('photo.jpg')
      const input = wrapper.find('input[type="file"]')

      Object.defineProperty(input.element, 'files', {
        value: [file],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      expect(wrapper.text()).toContain('Failed to compress photo.jpg')
    })

    it('should remove an image that failed to compress', async () => {
      mockCompressImage.mockRejectedValue(new Error('Compression failed'))

      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const input = wrapper.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', {
        value: [mockJpgFile('photo.jpg')],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      const vm = wrapper.vm as unknown as { images: unknown[], selectedImageId: string | null }
      expect(vm.images).toHaveLength(0)
      expect(vm.selectedImageId).toBeNull()
    })

    it('should pass the chosen format and size limit to the compressor', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const file = mockPngFile('diagram.png')
      const input = wrapper.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: [file], writable: false })
      await input.trigger('change')
      await flushPromises()

      await wrapper.find('#output-format').setValue('image/webp')
      await wrapper.find('#max-dimension').setValue('1600')
      await new Promise(resolve => setTimeout(resolve, 250))

      expect(mockCompressImage).toHaveBeenLastCalledWith(file, 75, 'image/webp', { maxDimension: 1600 })
    })

    it('should explain that the quality slider does not change PNG output', async () => {
      mockCompressImage.mockResolvedValue({
        blob: createMockBlob(800, 'image/png'),
        url: 'blob:compressed-url',
        format: 'image/png',
      })
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const input = wrapper.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: [mockPngFile('diagram.png')], writable: false })
      await input.trigger('change')
      await flushPromises()

      expect(wrapper.text()).toContain('the quality slider does not change PNG files')
    })

    it('should add a pasted picture', async () => {
      const wrapper = mount(ImageCompressor, { global: { stubs }, attachTo: document.body })
      const file = mockPngFile('image.png')
      const event = new Event('paste') as Event & { clipboardData: unknown }
      event.clipboardData = { files: [file] }
      window.dispatchEvent(event)
      await flushPromises()

      const vm = wrapper.vm as unknown as { images: unknown[] }
      expect(vm.images).toHaveLength(1)
      wrapper.unmount()
    })

    it('should never add a file that fails validation', async () => {
      mockValidateFile.mockImplementationOnce(() => {
        throw new Error('photo.heic has unsupported type "image/heic". Use PNG, JPG, or WebP.')
      })

      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const input = wrapper.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', {
        value: [mockJpgFile('photo.heic')],
        writable: false,
      })

      await input.trigger('change')
      await flushPromises()

      const vm = wrapper.vm as unknown as { images: unknown[] }
      expect(vm.images).toHaveLength(0)
      expect(mockCompressImage).not.toHaveBeenCalled()
      expect(wrapper.find('[role="alert"]').text()).toContain('unsupported type')
    })
  })

  // Several compressions of one picture can be in flight at once (a new
  // picture, then a quality change). Only the newest may land, and every
  // result that does not land must have its blob URL released.
  describe('results arriving out of order', () => {
    interface Result { blob: Blob, url: string, format: string }
    interface Vm {
      images: Array<{ id: string, compressedUrl: string | null }>
      quality: number
      isCompressing: boolean
      removeImage: (id: string) => void
      clearAll: () => void
    }

    const deferred = () => {
      let resolve!: (r: Result) => void
      const promise = new Promise<Result>((r) => {
        resolve = r
      })
      return { promise, resolve }
    }
    const result = (url: string): Result => ({ blob: createMockBlob(500, 'image/jpeg'), url, format: 'image/jpeg' })
    const debounce = () => new Promise(resolve => setTimeout(resolve, 250))

    // Unmount each wrapper so a debounced recompression cannot leak into the next test.
    const mounted: Array<ReturnType<typeof mount>> = []
    const mountIt = () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      mounted.push(wrapper)
      return wrapper
    }
    afterEach(() => {
      mounted.splice(0).forEach(w => w.unmount())
    })

    const drop = async (wrapper: ReturnType<typeof mount>, files: File[]) => {
      await wrapper.find('[class*="border-dashed"]').trigger('drop', { dataTransfer: { files } })
    }

    it('keeps the quality the user chose when pictures are dropped', async () => {
      const wrapper = mountIt()
      const vm = wrapper.vm as unknown as Vm
      vm.quality = 40
      await flushPromises()

      const file = mockJpgFile()
      await drop(wrapper, [file])
      await flushPromises()

      expect(mockCompressImage).toHaveBeenCalledWith(file, 40, 'original', { maxDimension: 0 })
    })

    it('does not recompress a picture already compressed at the current settings', async () => {
      const wrapper = mountIt()
      const vm = wrapper.vm as unknown as Vm
      const a = mockJpgFile('a.jpg')
      const b = mockJpgFile('b.jpg')
      await drop(wrapper, [a])
      await flushPromises()

      // B arrives after the change and is compressed at 50 straight away, so
      // the recompression that follows only needs to redo A.
      vm.quality = 50
      await drop(wrapper, [b])
      await flushPromises()
      await debounce()
      await flushPromises()

      expect(mockCompressImage.mock.calls.map(c => [c[0], c[1]])).toEqual([[a, 75], [b, 50], [a, 50]])
    })

    it('keeps the newest result when an older one arrives later, and releases the older one', async () => {
      const first = deferred()
      const second = deferred()
      mockCompressImage.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)

      const wrapper = mountIt()
      const vm = wrapper.vm as unknown as Vm
      await drop(wrapper, [mockJpgFile()])
      await flushPromises()

      vm.quality = 50
      await flushPromises()
      await debounce()
      expect(mockCompressImage).toHaveBeenCalledTimes(2)

      second.resolve(result('blob:new'))
      await flushPromises()
      first.resolve(result('blob:old'))
      await flushPromises()

      expect(vm.images[0]!.compressedUrl).toBe('blob:new')
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:old')
      expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:new')
      expect(vm.isCompressing).toBe(false)
    })

    it('releases the result of a picture removed while it was compressing', async () => {
      const pending = deferred()
      mockCompressImage.mockReturnValueOnce(pending.promise)

      const wrapper = mountIt()
      const vm = wrapper.vm as unknown as Vm
      await drop(wrapper, [mockJpgFile()])
      await flushPromises()

      vm.removeImage(vm.images[0]!.id)
      pending.resolve(result('blob:late'))
      await flushPromises()

      expect(vm.images).toHaveLength(0)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:late')
      expect(wrapper.text()).not.toContain('Failed to compress')
    })

    it('stops adding the rest of a batch after Clear all', async () => {
      const pending = deferred()
      mockCompressImage.mockReturnValueOnce(pending.promise)

      const wrapper = mountIt()
      const vm = wrapper.vm as unknown as Vm
      await drop(wrapper, [mockJpgFile('a.jpg'), mockJpgFile('b.jpg')])
      await flushPromises()

      vm.clearAll()
      pending.resolve(result('blob:a'))
      await flushPromises()

      expect(vm.images).toHaveLength(0)
      expect(mockCompressImage).toHaveBeenCalledTimes(1)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:a')
      expect(vm.isCompressing).toBe(false)
    })
  })

  describe('messages', () => {
    const choose = async (wrapper: ReturnType<typeof mount>, files: File[]) => {
      const input = wrapper.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: files, configurable: true })
      await input.trigger('change')
    }

    afterEach(() => {
      vi.useRealTimers()
    })

    it('keeps an error on screen until it is dismissed', async () => {
      vi.useFakeTimers()
      mockCompressImage.mockRejectedValue(new Error('Compression failed'))
      const wrapper = mount(ImageCompressor, { global: { stubs } })

      await choose(wrapper, [mockJpgFile('photo.jpg')])
      await vi.runAllTimersAsync()
      expect(wrapper.find('[role="alert"]').text()).toContain('Failed to compress photo.jpg')

      await wrapper.find('[aria-label="Dismiss messages"]').trigger('click')
      expect(wrapper.find('[role="alert"]').text()).toBe('')
      wrapper.unmount()
    })

    it('lists every error in a batch, not only the last', async () => {
      mockValidateFile
        .mockImplementationOnce(() => {
          throw new Error('a.gif has unsupported type')
        })
        .mockImplementationOnce(() => {
          throw new Error('b.gif has unsupported type')
        })
      const wrapper = mount(ImageCompressor, { global: { stubs } })

      await choose(wrapper, [mockJpgFile('a.gif'), mockJpgFile('b.gif')])
      await flushPromises()

      const alert = wrapper.find('[role="alert"]').text()
      expect(alert).toContain('a.gif has unsupported type')
      expect(alert).toContain('b.gif has unsupported type')
      wrapper.unmount()
    })

    it('starts each new batch with no old errors', async () => {
      mockValidateFile.mockImplementationOnce(() => {
        throw new Error('a.gif has unsupported type')
      })
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      await choose(wrapper, [mockJpgFile('a.gif')])
      await flushPromises()

      await choose(wrapper, [mockJpgFile('photo.jpg')])
      await flushPromises()

      expect(wrapper.find('[role="alert"]').text()).toBe('')
      wrapper.unmount()
    })

    it('announces progress and completion in a status region that is always present', async () => {
      let finish!: (r: unknown) => void
      mockCompressImage.mockReturnValueOnce(new Promise((r) => {
        finish = r
      }))
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const status = () => wrapper.find('[role="status"]')
      expect(status().exists()).toBe(true)

      await choose(wrapper, [mockJpgFile('photo.jpg')])
      await flushPromises()
      expect(status().text()).toContain('Compressing')

      finish({ blob: createMockBlob(800, 'image/jpeg'), url: 'blob:done', format: 'image/jpeg' })
      await flushPromises()
      expect(status().text()).toContain('1 image compressed')
      wrapper.unmount()
    })
  })

  describe('accessibility', () => {
    it('should have aria-label on file input', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const input = wrapper.find('input[type="file"]')
      expect(input.attributes('aria-label')).toBe('Select images to compress')
    })

    it('should have quality heading for screen readers', () => {
      const wrapper = mount(ImageCompressor, { global: { stubs } })
      const heading = wrapper.find('#quality-heading')
      expect(heading.exists()).toBe(true)
      expect(heading.text()).toContain('Quality')
    })
  })
})
