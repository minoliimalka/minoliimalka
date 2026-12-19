import { useEffect, useRef, useState } from "react"
import { pageSource } from "./portfolio"

interface ZoomModalProps {
  isOpen: boolean
  page: number
  totalPages: number
  title: string
  onClose: () => void
  onNavigate: (target: number) => void
}

export default function ZoomModal({
  isOpen,
  page,
  totalPages,
  title,
  onClose,
  onNavigate,
}: ZoomModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [zoomedPage, setZoomedPage] = useState<number | null>(null)
  const zoomed = isOpen && zoomedPage === page

  const toggleZoom = () => {
    setZoomedPage((current) => (current === page ? null : page))
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      setZoomedPage(null)
      onClose()
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
        return
      if (event.key === "ArrowLeft" && page > 1) {
        event.preventDefault()
        setZoomedPage(null)
        onNavigate(page - 1)
      } else if (event.key === "ArrowRight" && page < totalPages) {
        event.preventDefault()
        setZoomedPage(null)
        onNavigate(page + 1)
      }
    }

    dialog.addEventListener("close", handleClose)
    dialog.addEventListener("keydown", handleKeyDown)

    // Fallback light-dismiss for browsers without <dialog closedby="any"> (e.g., Safari).
    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleClose)
        dialog.removeEventListener("keydown", handleKeyDown)
      }
    }

    const outside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }

    let pressedOutside = false
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = outside(event)
    }
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && outside(event) && dialog.open) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener("pointerdown", handlePointerDown)
    dialog.addEventListener("pointerup", handlePointerUp)

    return () => {
      dialog.removeEventListener("close", handleClose)
      dialog.removeEventListener("keydown", handleKeyDown)
      dialog.removeEventListener("pointerdown", handlePointerDown)
      dialog.removeEventListener("pointerup", handlePointerUp)
    }
  }, [onClose, onNavigate, page, totalPages])

  return (
    <dialog
      ref={dialogRef}
      className="zoom-dialog"
      aria-labelledby="zoom-modal-title"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <header className="zoom-header">
        <div className="zoom-header-title">
          <h1 id="zoom-modal-title" className="zoom-heading">
            Page {String(page).padStart(2, "0")} / {totalPages}
          </h1>
          <span className="zoom-subheading">{title}</span>
        </div>
        <div className="zoom-actions">
          <div className="zoom-nav" aria-label="Zoomed page navigation">
            <button
              type="button"
              className="zoom-tool-button"
              disabled={page <= 1}
              onClick={() => {
                setZoomedPage(null)
                onNavigate(page - 1)
              }}
              aria-label="Previous page"
            >
              ←
            </button>
            <button
              type="button"
              className="zoom-tool-button"
              disabled={page >= totalPages}
              onClick={() => {
                setZoomedPage(null)
                onNavigate(page + 1)
              }}
              aria-label="Next page"
            >
              →
            </button>
          </div>
          <button
            type="button"
            className="zoom-toggle-button"
            aria-pressed={zoomed}
            onClick={toggleZoom}
          >
            {zoomed ? "Fit to screen" : "Zoom in"}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="zoom-close-button"
            aria-label="Close zoomed view"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </header>
      <div className="zoom-stage">
        {isOpen && (
          <button
            type="button"
            className={zoomed ? "zoom-image-button zoomed" : "zoom-image-button"}
            onClick={toggleZoom}
            aria-label={
              zoomed
                ? `Fit ${title} to screen`
                : `Zoom in on ${title}`
            }
          >
            <img
              src={pageSource(page, "full")}
              alt={title}
              className={zoomed ? "zoom-image zoomed" : "zoom-image"}
              draggable="false"
            />
          </button>
        )}
      </div>
    </dialog>
  )
}
