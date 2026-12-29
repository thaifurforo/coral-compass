import { useLayoutEffect, useRef, useState } from 'react'
import {
  popSheet,
  pushItem,
  pushRecipe,
  toggleGroupRow,
  topOrigin,
  topSheet,
  type SheetOrigin,
  type SheetStack,
} from './sheet-stack.ts'

type PendingFocus = { kind: 'open' } | { kind: 'back'; origin: SheetOrigin }

export function useSheetStack() {
  const [stack, setStack] = useState<SheetStack>([])
  const pending = useRef<PendingFocus | null>(null)

  useLayoutEffect(() => {
    const focus = pending.current
    pending.current = null
    if (focus) {
      applyPendingFocus(focus)
    }
  })

  return {
    stack,
    top: topSheet(stack),
    openItem: (itemId: string, controlKey: string) => {
      const origin = { scrollY: window.scrollY, controlKey }
      pending.current = { kind: 'open' }
      setStack((current) => pushItem(current, itemId, origin))
    },
    openRecipe: (recipeId: string, controlKey: string) => {
      const origin = { scrollY: window.scrollY, controlKey }
      pending.current = { kind: 'open' }
      setStack((current) => pushRecipe(current, recipeId, origin))
    },
    back: () => {
      const origin = topOrigin(stack)
      if (!origin) {
        return
      }
      pending.current = { kind: 'back', origin }
      setStack((current) => popSheet(current))
    },
    toggleGroupRow: (row: number) => setStack((current) => toggleGroupRow(current, row)),
    clear: () => setStack([]),
  }
}

function applyPendingFocus(focus: PendingFocus) {
  if (focus.kind === 'open') {
    const title = sheetTitle()
    if (title) {
      window.scrollTo(0, sheetTopOffset(title))
      focusTitle(title)
    }
    return
  }

  window.scrollTo(0, focus.origin.scrollY)
  const control = findControl(focus.origin.controlKey)
  if (control) {
    control.focus({ preventScroll: true })
    return
  }
  const fallback = sheetTitle() ?? screenTitle()
  if (fallback) {
    focusTitle(fallback)
  }
}

function sheetTitle(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-sheet-title]')
}

function screenTitle(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main .screen-heading h1')
}

function findControl(controlKey: string): HTMLElement | null {
  const controls = document.querySelectorAll<HTMLElement>('[data-sheet-control]')
  return Array.from(controls).find((control) => control.dataset.sheetControl === controlKey) ?? null
}

function sheetTopOffset(title: HTMLElement): number {
  const sheet = title.closest('section') ?? title
  return sheet.getBoundingClientRect().top + window.scrollY
}

function focusTitle(title: HTMLElement) {
  title.tabIndex = -1
  title.focus({ preventScroll: true })
}
