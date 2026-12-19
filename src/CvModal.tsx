import { useEffect, useRef, useState } from "react"
import { cvDownloadName, cvUrl } from "./portfolio"

interface CvModalProps {
  isOpen: boolean
  onClose: () => void
}

const MOBILE_QUERY = "(max-width: 700px), (hover: none) and (pointer: coarse)"

function isCompactPdfViewport() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function")
    return false
  return window.matchMedia(MOBILE_QUERY).matches
}

export default function CvModal({ isOpen, onClose }: CvModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [preferFallback, setPreferFallback] = useState(isCompactPdfViewport)
  const [forceInlinePreview, setForceInlinePreview] = useState(false)

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return
    const media = window.matchMedia(MOBILE_QUERY)
    const update = () => setPreferFallback(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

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
      setForceInlinePreview(false)
      onClose()
    }
    dialog.addEventListener("close", handleClose)

    // Fallback light-dismiss for browsers without <dialog closedby="any"> (e.g., Safari).
    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener("close", handleClose)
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
      dialog.removeEventListener("pointerdown", handlePointerDown)
      dialog.removeEventListener("pointerup", handlePointerUp)
    }
  }, [onClose])

  const showFallback = preferFallback && !forceInlinePreview

  return (
    <dialog
      ref={dialogRef}
      className="cv-dialog"
      aria-labelledby="cv-modal-title"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <header className="cv-header">
        <div className="cv-header-title">
          <h1 id="cv-modal-title" className="cv-heading">
            Curriculum Vitae
          </h1>
          <span className="cv-subheading">Minoli Imalka</span>
        </div>
        <div className="cv-actions">
          <a
            href={cvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cv-open-button"
          >
            <span>Open PDF</span>
          </a>
          <a
            href={cvUrl}
            download={cvDownloadName}
            className="cv-download-button"
            aria-label="Download Minoli Imalka CV"
          >
            <svg
              className="cv-btn-icon"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Download CV</span>
          </a>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="cv-close-button"
            aria-label="Close CV modal"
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
      <div className="cv-body">
        {isOpen &&
          (showFallback ? (
            <div className="cv-mobile-fallback">
              <p>
                Inline PDF previews can be limited on mobile browsers. Open the
                CV in a new tab or download it for the best reading experience.
              </p>
              <div className="cv-fallback-actions">
                <a
                  href={cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cv-download-button"
                >
                  Open PDF in New Tab
                </a>
                <a
                  href={cvUrl}
                  download={cvDownloadName}
                  className="cv-open-button"
                >
                  Download CV
                </a>
              </div>
              <button
                type="button"
                className="cv-inline-toggle"
                onClick={() => setForceInlinePreview(true)}
              >
                Try inline preview
              </button>
            </div>
          ) : (
            <iframe
              src={`${cvUrl}#view=FitH&toolbar=0`}
              title="Minoli Imalka Curriculum Vitae"
              className="cv-frame"
            />
          ))}
      </div>
    </dialog>
  )
}
