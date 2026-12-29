// Makes a .webp next to every .png / .jpg that a lesson uses (content/courses).
//   node scripts/make-webp.mjs          new and changed pictures only
//   node scripts/make-webp.mjs --all    all of them again
// Lessons keep naming the .png; lib/lesson-image.ts asks for the .webp. Keep the
// originals: phones with an older app, and browsers when a .webp is missing, use them.
import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"

const ROOT = path.resolve(import.meta.dirname, "..")
const COURSES = path.join(ROOT, "content/courses")
const MAX_WIDTH = 1600      // the enlarged view is never wider on a normal screen
const all = process.argv.includes("--all")

const used = new Set()
for (const f of fs.readdirSync(COURSES, { recursive: true })) {
  if (!/\.tsx?$/.test(f)) continue
  const text = fs.readFileSync(path.join(COURSES, f), "utf8")
  for (const m of text.matchAll(/!\[[^\]]*\]\((\/[^)]+\.(?:png|jpe?g))\)/gi)) used.add(decodeURI(m[1]))
}

let made = 0, before = 0, after = 0
const missing = []
const todo = [...used]
async function worker() {
  for (let src; (src = todo.pop()); ) {
    const from = path.join(ROOT, "public", src)
    const to = from.replace(/\.(png|jpe?g)$/i, ".webp")
    if (!fs.existsSync(from)) { missing.push(src); continue }
    if (all || !fs.existsSync(to) || fs.statSync(to).mtimeMs < fs.statSync(from).mtimeMs) {
      const img = sharp(from).resize({ width: MAX_WIDTH, withoutEnlargement: true })
      // Flat drawings are often smaller without any loss; photos and screenshots are not
      const [lossy, lossless] = await Promise.all([
        img.clone().webp({ quality: 88, effort: 4 }).toBuffer(),
        img.clone().webp({ lossless: true, effort: 1 }).toBuffer(),
      ])
      // Through a temporary name, so a stopped run never leaves half a picture
      fs.writeFileSync(to + ".part", lossless.length < lossy.length ? lossless : lossy)
      fs.renameSync(to + ".part", to)
      made++
    }
    before += fs.statSync(from).size
    after += fs.statSync(to).size
  }
}
await Promise.all(Array.from({ length: 4 }, worker))
console.log(`${used.size} lesson pictures, ${made} made now. ${(before / 1e6).toFixed(1)} MB → ${(after / 1e6).toFixed(1)} MB`)
if (missing.length) console.log("Not in public/:\n  " + missing.join("\n  "))
