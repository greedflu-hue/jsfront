import * as React from "react"

const EXIT_MS = 160

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

// Plays a closing animation for a modal overlay React has just removed:
// a non-interactive copy of its last frame fades out (and its panel
// shrinks slightly) over the page, then goes away. The modal itself has
// already unmounted, so nothing about how each modal opens, closes or
// clears its data has to change.
function playExit(overlay: HTMLElement) {
  const ghost = overlay.cloneNode(true) as HTMLElement
  ghost.removeAttribute("data-modal")
  ghost.setAttribute("aria-hidden", "true")
  ghost.style.pointerEvents = "none"
  // Don't replay the copy's open animation.
  for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) el.style.animation = "none"
  document.body.appendChild(ghost)

  // Scrollable areas come back at the top in a copy — put them back where
  // they were (tracked below as data-scroll-top).
  for (const el of ghost.querySelectorAll<HTMLElement>("[data-scroll-top]")) {
    el.scrollTop = Number(el.dataset.scrollTop)
  }

  const timing: KeyframeAnimationOptions = { duration: EXIT_MS, easing: "ease-in", fill: "forwards" }
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], timing)
  const panel = ghost.firstElementChild as HTMLElement | null
  panel?.animate([{ transform: "scale(1)" }, { transform: "scale(0.96)" }], timing)
  setTimeout(() => ghost.remove(), EXIT_MS + 40)
}

/**
 * Mount once in the app shell. Watches for any element marked
 * `data-modal` (a modal's backdrop/overlay) leaving the DOM and plays its
 * closing animation — every modal opens with a fade + zoom already.
 */
export function ModalExitAnimator() {
  React.useEffect(() => {
    if (prefersReducedMotion()) return

    // Remember where scrollable parts of an open modal are scrolled to.
    const onScroll = (e: Event) => {
      const target = e.target
      if (target instanceof HTMLElement && target.closest("[data-modal]")) {
        target.dataset.scrollTop = String(target.scrollTop)
      }
    }
    document.addEventListener("scroll", onScroll, true)

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.removedNodes) {
          if (!(node instanceof HTMLElement)) continue
          if (node.matches("[data-modal]")) playExit(node)
          else node.querySelectorAll<HTMLElement>("[data-modal]").forEach(playExit)
        }
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      document.removeEventListener("scroll", onScroll, true)
      observer.disconnect()
    }
  }, [])

  return null
}
