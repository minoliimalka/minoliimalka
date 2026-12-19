import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import App from "./App"
import { clearImageCache } from "./portfolio"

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
    queueMicrotask(() => this.onload?.())
  }

  async decode() {}
}

describe("App portfolio reader", () => {
  beforeEach(() => {
    clearImageCache()
    window.history.replaceState(null, "", "/")
    vi.stubGlobal("Image", MockImage)
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("navigates with buttons and keyboard shortcuts and highlights sections", async () => {
    render(<App />)

    expect(
      screen.getByRole("button", { name: "Previous page" }),
    ).toBeDisabled()

    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "About" })).toHaveAttribute(
        "aria-current",
        "page",
      )
    })

    // Page 3 (skills) remains inside the About section.
    fireEvent.keyDown(window, { key: "ArrowRight" })
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "About" })).toHaveAttribute(
        "aria-current",
        "page",
      )
    })
    expect(window.location.hash).toBe("#skills")

    // Jump to projects (page 4) and verify hotspots.
    fireEvent.click(screen.getByRole("button", { name: "Projects" }))
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Open Museum of Pure Air" }),
      ).toBeInTheDocument()
    })
    expect(screen.getByRole("button", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "page",
    )

    fireEvent.click(
      screen.getByRole("button", { name: "Open Museum of Pure Air" }),
    )
    await waitFor(() => {
      expect(window.location.hash).toBe("#museum-of-pure-air")
    })

    // Jump to End (contact page 15) and verify contact hotspots.
    fireEvent.keyDown(window, { key: "End" })
    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: "Email Minoli Imalka" }),
      ).toBeInTheDocument()
    })
    expect(screen.getByRole("button", { name: "Contact" })).toHaveAttribute(
      "aria-current",
      "page",
    )

    // Jump back to Home (cover page 1).
    fireEvent.keyDown(window, { key: "Home" })
    await waitFor(() => {
      expect(window.location.hash).toBe("")
    })
  })

  it("opens and closes the CV modal with download and open-in-new-tab links", () => {
    render(<App />)

    fireEvent.click(screen.getByRole("button", { name: "CV" }))
    const dialog = screen.getByRole("dialog", { name: "Curriculum Vitae" })
    expect(dialog).toHaveAttribute("open")
    expect(screen.getByRole("link", { name: "Open PDF" })).toHaveAttribute(
      "target",
      "_blank",
    )
    expect(
      screen.getByRole("link", { name: "Download Minoli Imalka CV" }),
    ).toHaveAttribute("download", "Minoli Imalka CV.pdf")

    fireEvent.click(screen.getByRole("button", { name: "Close CV modal" }))
    expect(dialog).not.toHaveAttribute("open")
  })

  it("opens the zoom modal, toggles zoom state, and closes cleanly", () => {
    render(<App />)

    fireEvent.click(
      screen.getByRole("button", { name: "Inspect page in full resolution" }),
    )
    const dialog = screen.getByRole("dialog", { name: /Page 01 \/ 15/i })
    expect(dialog).toHaveAttribute("open")

    const toggle = screen.getByRole("button", { name: "Zoom in" })
    expect(toggle).toHaveAttribute("aria-pressed", "false")
    fireEvent.click(toggle)
    expect(
      screen.getByRole("button", { name: "Fit to screen" }),
    ).toHaveAttribute("aria-pressed", "true")

    fireEvent.click(screen.getByRole("button", { name: "Close zoomed view" }))
    expect(dialog).not.toHaveAttribute("open")
  })
})
