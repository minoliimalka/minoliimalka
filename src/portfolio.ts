export type PageSection = "cover" | "about" | "projects" | "contact"

export interface PageInfo {
  number: number
  title: string
  slug: string
  section: PageSection
}

export const pageEntries: PageInfo[] = [
  {
    number: 1,
    title: "Architecture Portfolio · Minoli Imalka",
    slug: "cover",
    section: "cover",
  },
  {
    number: 2,
    title: "About Minoli Imalka",
    slug: "about",
    section: "about",
  },
  {
    number: 3,
    title: "Introduction & software skills",
    slug: "skills",
    section: "about",
  },
  {
    number: 4,
    title: "Selected projects",
    slug: "projects",
    section: "projects",
  },
  {
    number: 5,
    title: "Museum of Pure Air · Introduction",
    slug: "museum-of-pure-air",
    section: "projects",
  },
  {
    number: 6,
    title: "Museum of Pure Air · Interior views",
    slug: "museum-of-pure-air-views",
    section: "projects",
  },
  {
    number: 7,
    title: "Museum of Pure Air · Design journey",
    slug: "museum-of-pure-air-journey",
    section: "projects",
  },
  {
    number: 8,
    title: "Fabric Printing Factory",
    slug: "fabric-printing-factory",
    section: "projects",
  },
  {
    number: 9,
    title: "Fabric Printing Factory · Details",
    slug: "fabric-printing-factory-details",
    section: "projects",
  },
  {
    number: 10,
    title: "Siriwardena House · Plans",
    slug: "siriwardena-house",
    section: "projects",
  },
  {
    number: 11,
    title: "Siriwardena House · Sections",
    slug: "siriwardena-house-sections",
    section: "projects",
  },
  {
    number: 12,
    title: "The Flowspace · Kayak hub",
    slug: "the-flowspace",
    section: "projects",
  },
  {
    number: 13,
    title: "Arena for Drama Therapy",
    slug: "arena-for-drama-therapy",
    section: "projects",
  },
  {
    number: 14,
    title: "Arena for Drama Therapy · Drawings",
    slug: "arena-for-drama-therapy-drawings",
    section: "projects",
  },
  {
    number: 15,
    title: "Get in touch",
    slug: "contact",
    section: "contact",
  },
]

export const pages = pageEntries.map((entry) => entry.title)

export const ABOUT_PAGE = 2
export const PROJECTS_PAGE = 4
export const CONTACT_PAGE = 15

export interface ProjectItem {
  name: string
  page: number
  left: number
  width: number
}

export const projects: ProjectItem[] = [
  { name: "Museum of Pure Air", page: 5, left: 11.75, width: 15.29 },
  { name: "Fabric Printing Factory", page: 8, left: 28.54, width: 17.12 },
  { name: "Siriwardena House", page: 10, left: 46.58, width: 17.08 },
  { name: "The Flowspace", page: 12, left: 64.83, width: 15.29 },
  { name: "Arena for Drama Therapy", page: 13, left: 81.12, width: 15.29 },
]

export interface ContactLink {
  key: string
  href: string
  label: string
  className: string
  external: boolean
}

export const contactLinks: ContactLink[] = [
  {
    key: "phone",
    href: "tel:+94763624236",
    label: "Call Minoli Imalka",
    className: "phone",
    external: false,
  },
  {
    key: "email",
    href: "mailto:minoliimalka2003@gmail.com",
    label: "Email Minoli Imalka",
    className: "email",
    external: false,
  },
  {
    key: "website",
    href: "https://minoliimalka.studio/",
    label: "Visit Minoli Imalka's portfolio website",
    className: "website",
    external: true,
  },
]

export const cvUrl = `${import.meta.env.BASE_URL}CV/minoli-imalka-cv.pdf`
export const cvDownloadName = "Minoli Imalka CV.pdf"

export const PAGE_IMAGE_SIZES = "(max-width: 1280px) 100vw, 92vw"

export function pageSource(page: number, variant: "full" | "medium" = "full") {
  const num = String(page).padStart(2, "0")
  const suffix = variant === "medium" ? "-1280" : ""
  return `${import.meta.env.BASE_URL}portfolio/page-${num}${suffix}.webp`
}

export function pageSrcSet(page: number) {
  return `${pageSource(page, "medium")} 1280w, ${pageSource(page, "full")} 2400w`
}

export function preferredPageVariant(): "medium" | "full" {
  if (typeof window === "undefined") return "full"
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const targetWidth =
    window.innerWidth <= 1280
      ? window.innerWidth * dpr
      : window.innerWidth * 0.92 * dpr
  return targetWidth <= 1280 ? "medium" : "full"
}

export function pageFromHash(hash: string): { page: number; showCv: boolean } {
  const cleaned = hash.replace(/^#/, "").trim().toLowerCase()
  if (!cleaned) return { page: 1, showCv: false }
  if (cleaned === "cv") return { page: 1, showCv: true }

  const slugMatch = pageEntries.find((entry) => entry.slug === cleaned)
  if (slugMatch) return { page: slugMatch.number, showCv: false }

  const pageMatch = /^(?:page[-=])?(\d+)$/.exec(cleaned)
  if (pageMatch) {
    const parsed = Number(pageMatch[1])
    const clamped = Math.max(1, Math.min(pageEntries.length, parsed))
    return { page: clamped, showCv: false }
  }

  return { page: 1, showCv: false }
}

export function hashForPage(page: number): string {
  const clamped = Math.max(1, Math.min(pageEntries.length, page))
  if (clamped === 1) return ""
  return `#${pageEntries[clamped - 1].slug}`
}

const MAX_CACHED_IMAGES = 6
const images = new Map<string, Promise<HTMLImageElement>>()

export function clearImageCache() {
  images.clear()
}

// Decode neighbors ahead of time with an LRU cap so memory stays bounded.
export function loadPage(page: number): Promise<HTMLImageElement> {
  const variant = preferredPageVariant()
  const cacheKey = `${page}:${variant}`
  const cached = images.get(cacheKey)
  if (cached) {
    // Refresh insertion order to mark this page as most recently used.
    images.delete(cacheKey)
    images.set(cacheKey, cached)
    return cached
  }
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = async () => {
      try {
        if (typeof image.decode === "function") {
          await image.decode()
        }
        resolve(image)
      } catch (error) {
        images.delete(cacheKey)
        reject(error)
      }
    }
    image.onerror = () => {
      images.delete(cacheKey)
      reject(new Error("This page could not be loaded. Please try again."))
    }
    // Avoid srcset here so naturalWidth/naturalHeight always match raw bitmap pixels for Canvas 2D.
    image.src = pageSource(page, variant)
  })
  images.set(cacheKey, promise)
  if (images.size > MAX_CACHED_IMAGES) {
    const oldest = images.keys().next().value
    if (oldest !== undefined) images.delete(oldest)
  }
  return promise
}
