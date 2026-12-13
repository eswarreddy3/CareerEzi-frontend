// Turns report HTML into a downloaded A4 PDF file that looks the same on every device.
//
// Not window.print(): that depends on each browser's margins, scale, paper size and
// popup settings. The HTML is laid out in a hidden iframe at a fixed A4 width, so the
// site's own styles, dark mode and the phone's screen size can't affect it.
//
// Page breaks: `.keep` blocks and table rows are never cut; a `.lead` (headings before
// a table) stays with the table's first rows; a table's header row repeats on the next page.

const PAGE_W = 794 // A4 at 96 dpi
const PAGE_H = 1123
const TOP = 36
const BOTTOM = 44 // room for the page number
const SCALE = 2

interface Page { start: number; end: number; head: { y: number; h: number } | null }

function paginate(doc: Document): Page[] {
  const top = (el: Element) => el.getBoundingClientRect().top
  const bottom = (el: Element) => el.getBoundingClientRect().bottom
  const blocks = Array.from(doc.querySelectorAll(".keep, tr"), (el) => [top(el), bottom(el)])
  doc.querySelectorAll(".lead").forEach((lead) => {
    const next = lead.nextElementSibling
    const rows = next?.querySelectorAll("tbody tr")
    const end = rows?.length ? rows[Math.min(1, rows.length - 1)] : next
    blocks.push([top(lead), bottom(end ?? lead)])
  })
  const tables = Array.from(doc.querySelectorAll("table"), (t) => {
    const head = t.querySelector("thead")!
    return { bodyTop: bottom(head), end: bottom(t), y: top(head), h: bottom(head) - top(head) }
  })

  const total = doc.body.scrollHeight
  const pages: Page[] = []
  let start = 0
  while (start < total - 1) {
    const inside = tables.find((t) => start > t.y && start >= t.bodyTop - 1 && start < t.end - 1)
    const head = inside ? { y: inside.y, h: inside.h } : null
    const limit = start + PAGE_H - TOP - BOTTOM - (head?.h ?? 0)
    let end = Math.min(limit, total)
    if (limit < total) {
      for (;;) {
        const cut = blocks.find(([a, b]) => a > start + 1 && a < end - 0.5 && b > end + 0.5)
        if (!cut) break
        end = cut[0]
      }
    }
    pages.push({ start, end, head })
    start = end
  }
  return pages
}

export async function downloadHtmlPdf(filename: string, css: string, body: string, footer: string) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas")])

  const frame = document.createElement("iframe")
  frame.setAttribute("aria-hidden", "true")
  frame.tabIndex = -1
  // No scripts inside; same-origin so html2canvas can read the layout
  frame.setAttribute("sandbox", "allow-same-origin")
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_W}px;height:${PAGE_H}px;border:0`
  // html2canvas finds the text baseline with a 1px <img> it adds to this page, not the iframe.
  // Tailwind makes images `display:block`, which would draw all text a few pixels too low.
  const baselineFix = document.createElement("style")
  baselineFix.textContent = `body > div[style*="hidden"] > img[width="1"][height="1"]{display:inline!important}`
  document.head.appendChild(baselineFix)
  try {
    await new Promise<void>((resolve) => {
      frame.onload = () => resolve()
      frame.srcdoc = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>
        *{box-sizing:border-box;margin:0;padding:0}
        html{color-scheme:light;-webkit-text-size-adjust:100%;text-size-adjust:100%}
        body{width:${PAGE_W}px;padding:0 40px;background:#fff;color:#111827;font:13px/1.4 Arial,Helvetica,sans-serif}
        ${css}</style></head><body>${body}</body></html>`
      document.body.appendChild(frame)
    })
    const doc = frame.contentDocument!
    // Full height, so nothing is scrolled out of view while it is drawn
    frame.style.height = `${doc.body.scrollHeight}px`
    const pages = paginate(doc)

    // One canvas per page: phones refuse the very tall canvas a long report would need
    const draw = (y: number, height: number) => html2canvas(doc.body, {
      scale: SCALE, backgroundColor: "#ffffff", logging: false,
      x: 0, y, width: PAGE_W, height, windowWidth: PAGE_W, windowHeight: doc.body.scrollHeight, scrollX: 0, scrollY: 0,
    })

    const pdf = new jsPDF({ unit: "px", format: [PAGE_W, PAGE_H], hotfixes: ["px_scaling"], compress: true })
    for (const [i, page] of pages.entries()) {
      if (i) pdf.addPage([PAGE_W, PAGE_H])
      let y = TOP
      if (page.head) {
        pdf.addImage((await draw(page.head.y, page.head.h)).toDataURL("image/jpeg", 0.95), "JPEG", 0, y, PAGE_W, page.head.h)
        y += page.head.h
      }
      const h = Math.ceil(page.end - page.start)
      pdf.addImage((await draw(page.start, h)).toDataURL("image/jpeg", 0.95), "JPEG", 0, y, PAGE_W, h)
      pdf.setFontSize(8).setTextColor("#6b7280")
      pdf.text(footer, 40, PAGE_H - 22)
      pdf.text(`Page ${i + 1} of ${pages.length}`, PAGE_W - 40, PAGE_H - 22, { align: "right" })
    }
    pdf.setProperties({ title: filename })
    await pdf.save(`${filename}.pdf`, { returnPromise: true })
  } finally {
    frame.remove()
    baselineFix.remove()
  }
}

/** A photo as a round PNG data URL, or null if it is missing, blocked or slow: a report never waits on it. */
export async function roundPhoto(url: string | null | undefined, size = 68, timeoutMs = 5000): Promise<string | null> {
  if (!url) return null
  // Preset avatars are SVGs without a fixed size, which some browsers can't draw; ask for the PNG
  const src = url.replace(/^(https:\/\/api\.dicebear\.com\/[^?]+)\/svg\b/, "$1/png")
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), timeoutMs)
  let blobUrl = ""
  try {
    const res = await fetch(src, { signal: abort.signal })
    if (!res.ok) return null
    blobUrl = URL.createObjectURL(await res.blob())
    const img = new Image()
    img.src = blobUrl
    await img.decode()
    const px = size * 3
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = px
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2)
    ctx.clip()
    const scale = px / Math.min(img.naturalWidth, img.naturalHeight)
    const w = img.naturalWidth * scale
    const h = img.naturalHeight * scale
    ctx.drawImage(img, (px - w) / 2, (px - h) / 2, w, h)
    return canvas.toDataURL("image/png")
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    if (blobUrl) URL.revokeObjectURL(blobUrl)
  }
}
