/**
 * The small .webp made from a lesson picture (scripts/make-webp.mjs), or the same
 * address when there is none for it (other sites, .gif). Fall back to the original
 * when it fails to load.
 */
export function lessonImage(src: string): string {
  return /^\/(?!\/).+\.(png|jpe?g)$/i.test(src) ? src.replace(/\.[a-z]+$/i, ".webp") : src
}
