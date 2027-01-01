/** Study time a day for the daily path. Same limits as the backend (coach/path.py). */
export const STUDY_MIN = 30
export const STUDY_MAX = 420
export const STUDY_STEP = 15
export const STUDY_DEFAULT = 45
export const STUDY_PRESETS = [30, 60, 120, 240, 420]

/** "45 min", "2 h", "2 h 30 min" */
export function studyTime(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ")
}
