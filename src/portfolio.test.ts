import { afterEach, describe, expect, it, vi } from "vitest"
import {
  clearImageCache,
  hashForPage,
  loadPage,
  pageFromHash,
  pageSource,
  pageSrcSet,
  preferredPageVariant,
} from "./portfolio"

describe("portfolio helpers", () => {
  afterEach(() => {
    clearImageCache()
    vi.restoreAllMocks()
  })

  it("parses empty, slug, cv, numeric, and out-of-range hashes", () => {
    expect(pageFromHash("")).toEqual({ page: 1, showCv: false })
    expect(pageFromHash("#cv")).toEqual({ page: 1, showCv: true })
    expect(pageFromHash("#museum-of-pure-air")).toEqual({
      page: 5,
      showCv: false,
    })
    expect(pageFromHash("#page-5")).toEqual({ page: 5, showCv: false })
    expect(pageFromHash("#page=10")).toEqual({ page: 10, showCv: false })
    expect(pageFromHash("#12")).toEqual({ page: 12, showCv: false })
    expect(pageFromHash("#99")).toEqual({ page: 15, showCv: false })
    expect(pageFromHash("#0")).toEqual({ page: 1, showCv: false })
    expect(pageFromHash("#unknown-slug")).toEqual({ page: 1, showCv: false })
  })

  it("formats hashes for pages", () => {
    expect(hashForPage(1)).toBe("")
    expect(hashForPage(2)).toBe("#about")
    expect(hashForPage(5)).toBe("#museum-of-pure-air")
    expect(hashForPage(15)).toBe("#contact")
  })

  it("builds full and responsive image URLs", () => {
    const base = import.meta.env.BASE_URL
    expect(pageSource(1)).toBe(`${base}portfolio/page-01.webp`)
    expect(pageSource(1, "medium")).toBe(`${base}portfolio/page-01-1280.webp`)
    expect(pageSrcSet(4)).toBe(
      `${base}portfolio/page-04-1280.webp 1280w, ${base}portfolio/page-04.webp 2400w`,
    )
  })

  it("selects medium or full variant based on viewport width and DPR", () => {
    const originalWidth = window.innerWidth
    const originalDpr = window.devicePixelRatio

    try {
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: 390,
      })
      Object.defineProperty(window, "devicePixelRatio", {
        configurable: true,
        value: 2,
      })
      expect(preferredPageVariant()).toBe("medium")

      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: 1280,
      })
      Object.defineProperty(window, "devicePixelRatio", {
        configurable: true,
        value: 1,
      })
      expect(preferredPageVariant()).toBe("medium")

      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: 1920,
      })
      Object.defineProperty(window, "devicePixelRatio", {
        configurable: true,
        value: 1,
      })
      expect(preferredPageVariant()).toBe("full")

      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: 1440,
      })
      Object.defineProperty(window, "devicePixelRatio", {
        configurable: true,
        value: 2,
      })
      expect(preferredPageVariant()).toBe("full")
    } finally {
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        value: originalWidth,
      })
      Object.defineProperty(window, "devicePixelRatio", {
        configurable: true,
        value: originalDpr,
      })
    }
  })

  it("evicts least recently used images beyond cache capacity and omits srcset", async () => {
    const created: number[] = []
    const srcsets: string[] = []
    class MockImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      sizes = ""
      srcset = ""
      private _src = ""

      get src() {
        return this._src
      }

      set src(value: string) {
        this._src = value
        srcsets.push(this.srcset)
        const match = /page-(\d+)(?:-1280)?\.webp/.exec(value)
        if (match) created.push(Number(match[1]))
        queueMicrotask(() => this.onload?.())
      }

      async decode() {}
    }

    vi.stubGlobal("Image", MockImage)

    for (let i = 1; i <= 7; i += 1) {
      await loadPage(i)
    }
    expect(created).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(srcsets.every((value) => value === "")).toBe(true)

    // Page 2 is still cached, so loading it should not allocate a new Image.
    await loadPage(2)
    expect(created).toEqual([1, 2, 3, 4, 5, 6, 7])

    // Page 1 was evicted when page 7 was inserted, so it reloads.
    await loadPage(1)
    expect(created).toEqual([1, 2, 3, 4, 5, 6, 7, 1])
  })
})
