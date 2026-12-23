"use client"

/**
 * The public pages' own look (home page and sign-in pages): white by default,
 * navy after the visitor presses the sun/moon button. Kept apart from the
 * app's light/dark theme. Tokens: `.landing-home` / `.landing-home.landing-dark`
 * in globals.css.
 */

import { useEffect, useState } from "react"

export const HOME_LOOK_KEY = "careerezi-home-look"

export type HomeLook = "light" | "dark"

export function useHomeLook() {
  const [look, setLook] = useState<HomeLook>("light")
  useEffect(() => {
    if (localStorage.getItem(HOME_LOOK_KEY) === "dark") setLook("dark")
  }, [])
  const toggle = () => setLook((l) => {
    const next = l === "dark" ? "light" : "dark"
    localStorage.setItem(HOME_LOOK_KEY, next)
    return next
  })
  /** Classes for the page wrapper. The light one blocks `dark:` variants from the app theme. */
  const wrapper = `landing-home ${look === "dark" ? "landing-dark dark" : "pf-force-light"}`
  return { look, toggle, wrapper }
}
