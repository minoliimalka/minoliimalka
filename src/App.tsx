import { useCallback, useEffect, useRef, useState } from "react"
import CvModal from "./CvModal"
import PageTurn, { type Turn } from "./PageTurn"
import ZoomModal from "./ZoomModal"
import {
  ABOUT_PAGE,
  CONTACT_PAGE,
  PROJECTS_PAGE,
  contactLinks,
  hashForPage,
  loadPage,
  pageEntries,
  pageFromHash,
  pageSource,
  pages,
  preferredPageVariant,
  projects,
} from "./portfolio"

function updateUrlHash(hash: string) {
  if (window.location.hash === hash) return
  const next = hash || window.location.pathname + window.location.search
  window.history.pushState(null, "", next)
}

export default function App() {
  const [page, setPage] = useState(
    () => pageFromHash(window.location.hash).page,
  )
  const [turn, setTurn] = useState<Turn | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showCv, setShowCv] = useState(
    () => pageFromHash(window.location.hash).showCv,
  )
  const [showZoom, setShowZoom] = useState(false)
  const [imageVersion, setImageVersion] = useState(0)

  const pageRef = useRef(page)
  const turnRef = useRef<Turn | null>(turn)
  const navIdRef = useRef(0)
  const lastAttemptRef = useRef<number | null>(null)
  const mounted = useRef(true)
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const wheel = useRef({ distance: 0, last: 0 })
  const book = useRef<HTMLDivElement>(null)

  useEffect(() => {
    pageRef.current = page
    turnRef.current = turn
  }, [page, turn])

  const goToPage = useCallback(
    async (target: number, options?: { skipHistory?: boolean }) => {
      const to = Math.max(1, Math.min(pages.length, target))
      const activeTurn = turnRef.current
      const current = activeTurn ? activeTurn.to : pageRef.current

      if (to === current && !activeTurn) return
      if (activeTurn) {
        pageRef.current = activeTurn.to
        turnRef.current = null
        setPage(activeTurn.to)
        setTurn(null)
        if (to === activeTurn.to) {
          if (!options?.skipHistory) updateUrlHash(hashForPage(to))
          return
        }
      }

      const requestId = ++navIdRef.current
      lastAttemptRef.current = to
      setLoading(true)
      setError("")

      try {
        const [image] = await Promise.all([loadPage(current), loadPage(to)])
        if (!mounted.current || navIdRef.current !== requestId) return

        if (!options?.skipHistory) {
          updateUrlHash(hashForPage(to))
        }

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          pageRef.current = to
          setPage(to)
        } else {
          const nextTurn: Turn = {
            from: current,
            to,
            image,
            direction: to > current ? "forward" : "backward",
          }
          turnRef.current = nextTurn
          setTurn(nextTurn)
        }
      } catch {
        if (mounted.current && navIdRef.current === requestId) {
          setError("This page could not be loaded. Please try again.")
        }
      } finally {
        if (mounted.current && navIdRef.current === requestId) {
          setLoading(false)
        }
      }
    },
    [],
  )

  const completeTurn = useCallback(() => {
    const activeTurn = turnRef.current
    if (!activeTurn) return
    pageRef.current = activeTurn.to
    turnRef.current = null
    setPage(activeTurn.to)
    setTurn(null)
  }, [])

  const openCv = useCallback(() => {
    setShowCv(true)
  }, [])

  const closeCv = useCallback(() => {
    setShowCv(false)
    if (window.location.hash.toLowerCase() === "#cv") {
      updateUrlHash(hashForPage(pageRef.current))
    }
  }, [])

  const closeZoom = useCallback(() => {
    setShowZoom(false)
  }, [])

  const handleZoomNavigate = useCallback((target: number) => {
    const to = Math.max(1, Math.min(pages.length, target))
    navIdRef.current += 1
    turnRef.current = null
    setTurn(null)
    setLoading(false)
    setError("")
    pageRef.current = to
    setPage(to)
    updateUrlHash(hashForPage(to))
  }, [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    const syncFromHash = () => {
      const next = pageFromHash(window.location.hash)
      if (next.showCv) {
        setShowCv(true)
        return
      }
      setShowCv(false)
      if (next.page !== (turnRef.current?.to ?? pageRef.current)) {
        void goToPage(next.page, { skipHistory: true })
      }
    }
    window.addEventListener("popstate", syncFromHash)
    window.addEventListener("hashchange", syncFromHash)
    return () => {
      window.removeEventListener("popstate", syncFromHash)
      window.removeEventListener("hashchange", syncFromHash)
    }
  }, [goToPage])

  useEffect(() => {
    for (const neighbor of [page, page - 1, page + 1]) {
      if (neighbor > 0 && neighbor <= pages.length) {
        void loadPage(neighbor).catch(() => {})
      }
    }
  }, [page])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (showCv || showZoom) return
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.repeat
      )
        return
      if (
        event.target instanceof HTMLElement &&
        event.target.closest(
          "input, select, textarea, [contenteditable='true']",
        )
      )
        return
      if (event.key.toLowerCase() === "z") {
        event.preventDefault()
        setShowZoom(true)
        return
      }
      const current = turnRef.current?.to ?? pageRef.current
      const targets: Record<string, number> = {
        ArrowRight: current + 1,
        PageDown: current + 1,
        ArrowLeft: current - 1,
        PageUp: current - 1,
        Home: 1,
        End: pages.length,
      }
      if (event.key in targets) {
        event.preventDefault()
        void goToPage(targets[event.key])
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [goToPage, showCv, showZoom])

  useEffect(() => {
    const element = book.current
    if (!element) return
    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return
      event.preventDefault()
      const now = performance.now()
      const gap = now - wheel.current.last
      wheel.current.last = now
      if (loading) {
        wheel.current.distance = Infinity
        return
      }
      // Consume trackpad momentum until a fresh gesture begins.
      if (wheel.current.distance === Infinity && gap < 180) return
      if (gap > 180 || wheel.current.distance === Infinity)
        wheel.current.distance = 0
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY
      wheel.current.distance +=
        delta *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? element.clientHeight
            : 1)
      if (Math.abs(wheel.current.distance) > 55) {
        const current = turnRef.current?.to ?? pageRef.current
        void goToPage(current + Math.sign(wheel.current.distance))
        wheel.current.distance = Infinity
      }
    }
    element.addEventListener("wheel", handleWheel, { passive: false })
    return () => element.removeEventListener("wheel", handleWheel)
  }, [goToPage, loading])

  const isBusy = loading || !!turn
  const displayPage = turn?.to ?? page
  const section = pageEntries[displayPage - 1].section

  const handleRetry = () => {
    const target = lastAttemptRef.current
    if (target && target !== pageRef.current) {
      void goToPage(target)
    } else {
      setError("")
      setImageVersion((current) => current + 1)
    }
  }

  return (
    <main className="portfolio-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand-button"
          onClick={() => void goToPage(1)}
          aria-label="Go to portfolio cover"
        >
          <span>MINOLI IMALKA</span>
          <span className="brand-subtitle">Architectural Design</span>
        </button>
        <nav className="header-nav" aria-label="Portfolio sections">
          <button
            type="button"
            onClick={() => void goToPage(ABOUT_PAGE)}
            aria-current={section === "about" ? "page" : undefined}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => void goToPage(PROJECTS_PAGE)}
            aria-current={section === "projects" ? "page" : undefined}
          >
            Projects
          </button>
          <button
            type="button"
            onClick={openCv}
            aria-haspopup="dialog"
            aria-expanded={showCv}
          >
            CV
          </button>
          <button
            type="button"
            onClick={() => void goToPage(CONTACT_PAGE)}
            aria-current={section === "contact" ? "page" : undefined}
          >
            Contact
          </button>
        </nav>
      </header>
      <section
        className="book-area"
        aria-label="Interactive architecture portfolio"
      >
        <div
          className="book"
          ref={book}
          aria-busy={isBusy}
          onDoubleClick={(event) => {
            if ((event.target as HTMLElement).closest("a, button")) return
            setShowZoom(true)
          }}
          onPointerDown={(event) => {
            if (
              !event.isPrimary ||
              event.button !== 0 ||
              (event.target as HTMLElement).closest("a, button")
            )
              return
            pointer.current = { x: event.clientX, y: event.clientY }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerUp={(event) => {
            const start = pointer.current
            pointer.current = null
            if (!start) return
            const dx = event.clientX - start.x
            const dy = event.clientY - start.y
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
              const current = turnRef.current?.to ?? pageRef.current
              void goToPage(current + (dx < 0 ? 1 : -1))
            }
          }}
          onPointerCancel={() => {
            pointer.current = null
          }}
        >
          <img
            key={`${displayPage}-${imageVersion}`}
            className="page-image"
            src={pageSource(displayPage, preferredPageVariant())}
            alt={pages[displayPage - 1]}
            width="2400"
            height="1350"
            draggable="false"
            fetchPriority="high"
            onError={() =>
              setError(
                "This page could not be loaded. Please check your connection and reload.",
              )
            }
          />
          {turn && <PageTurn turn={turn} onComplete={completeTurn} />}
          {!isBusy &&
            page === PROJECTS_PAGE &&
            projects.map((project) => (
              <button
                key={project.name}
                type="button"
                className="project-hotspot"
                style={{
                  left: `${project.left}%`,
                  width: `${project.width}%`,
                }}
                onClick={() => void goToPage(project.page)}
                aria-label={`Open ${project.name}`}
              />
            ))}
          {!isBusy &&
            page === CONTACT_PAGE &&
            contactLinks.map((link) => (
              <a
                key={link.key}
                className={`contact-hotspot ${link.className}`}
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                aria-label={link.label}
              />
            ))}
          {loading && (
            <output className="loading-label">Preparing page…</output>
          )}
        </div>
      </section>
      <footer className="reader-bar">
        <div className="page-caption">
          <span className="eyebrow">SELECTED WORKS</span>
          <span>{pages[displayPage - 1]}</span>
        </div>
        <div className="controls-group">
          <nav className="page-controls" aria-label="Page navigation">
            <button
              type="button"
              className="arrow-button"
              onClick={() => void goToPage(displayPage - 1)}
              disabled={displayPage === 1}
              aria-label="Previous page"
            >
              ←
            </button>
            <label className="page-picker">
              <span className="sr-only">Go to page</span>
              <select
                value={displayPage}
                onChange={(event) => void goToPage(Number(event.target.value))}
              >
                {pages.map((title, index) => (
                  <option key={title} value={index + 1}>
                    {String(index + 1).padStart(2, "0")} — {title}
                  </option>
                ))}
              </select>
              <span aria-hidden="true">
                {String(displayPage).padStart(2, "0")}{" "}
                <span className="page-total">/ {pages.length}</span>
              </span>
            </label>
            <button
              type="button"
              className="arrow-button"
              onClick={() => void goToPage(displayPage + 1)}
              disabled={displayPage === pages.length}
              aria-label="Next page"
            >
              →
            </button>
          </nav>
          <button
            type="button"
            className="zoom-button"
            onClick={() => setShowZoom(true)}
            aria-label="Inspect page in full resolution"
            aria-haspopup="dialog"
            aria-expanded={showZoom}
            title="Inspect page (Z)"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>
        </div>
        <span className="reader-hint">
          Scroll, swipe or use <span aria-hidden="true">← →</span>
          <span className="sr-only">arrow keys</span>
        </span>
        <div
          className="reading-progress"
          style={{ width: `${(displayPage / pages.length) * 100}%` }}
        />
      </footer>
      <output className="sr-only" aria-live="polite">
        Page {displayPage} of {pages.length}: {pages[displayPage - 1]}
      </output>
      {error && (
        <div className="error-message" role="alert">
          <span>{error}</span>
          <button type="button" className="error-retry" onClick={handleRetry}>
            Retry
          </button>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}
      <CvModal isOpen={showCv} onClose={closeCv} />
      <ZoomModal
        isOpen={showZoom}
        page={displayPage}
        totalPages={pages.length}
        title={pages[displayPage - 1]}
        onClose={closeZoom}
        onNavigate={handleZoomNavigate}
      />
    </main>
  )
}
