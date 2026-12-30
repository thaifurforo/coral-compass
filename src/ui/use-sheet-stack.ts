import { useLayoutEffect, useReducer, useRef } from 'react'
import {
  initialSheetNavigation,
  reduceSheetNavigation,
  topSheet,
  type SheetEntry,
} from './sheet-stack.ts'

export function useSheetStack() {
  const [{ stack, transition }, dispatch] = useReducer(reduceSheetNavigation, initialSheetNavigation)
  const applied = useRef(transition)

  useLayoutEffect(() => {
    if (applied.current === transition) {
      return
    }
    applied.current = transition

    if (transition.kind === 'open') {
      const title = sheetTitle()
      if (title) {
        const sheet = title.closest('section') ?? title
        sheet.scrollIntoView({ block: 'start', inline: 'nearest' })
        focusTitle(title)
      }
    } else if (transition.kind === 'back') {
      window.scrollTo(0, transition.origin.scrollY)
      const control = findControl(transition.origin.controlKey)
      const target = control ?? sheetTitle() ?? screenTitle()
      if (target) {
        revealFocusTarget(target)
        if (control) {
          control.focus({ preventScroll: true })
        } else {
          focusTitle(target)
        }
      }
    }
  }, [transition])

  function open(sheet: SheetEntry['kind'], id: string, controlKey: string) {
    const origin = { scrollY: window.scrollY, controlKey }
    dispatch({ kind: 'open', sheet, id, origin, seen: transition })
  }

  return {
    stack,
    top: topSheet(stack),
    openItem: (id: string, controlKey: string) => open('item', id, controlKey),
    openRecipe: (id: string, controlKey: string) => open('recipe', id, controlKey),
    back: () => dispatch({ kind: 'back', seen: transition }),
    toggleGroupRow: (row: string) => dispatch({ kind: 'toggleGroupRow', row }),
    clear: () => dispatch({ kind: 'clear' }),
  }
}

function sheetTitle(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-sheet-title]')
}

export function screenTitle(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main .screen-heading h1')
}

function findControl(controlKey: string): HTMLElement | null {
  const controls = document.querySelectorAll<HTMLElement>('[data-sheet-control]')
  return Array.from(controls).find((control) => control.dataset.sheetControl === controlKey) ?? null
}

export function focusTitle(title: HTMLElement) {
  title.tabIndex = -1
  title.focus({ preventScroll: true })
}

export function revealFocusTarget(target: HTMLElement) {
  const { top, bottom, left, right } = target.getBoundingClientRect()
  const root = document.documentElement
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(root)
  const topPadding = Number.parseFloat(scrollPaddingTop) || 0
  const bottomPadding = Number.parseFloat(scrollPaddingBottom) || 0
  if (top < topPadding || bottom > root.clientHeight - bottomPadding || left < 0 || right > root.clientWidth) {
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
