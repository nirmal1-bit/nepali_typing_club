import { useLayoutEffect, type RefObject } from 'react'

/** Keep the line being typed visible: with the previous line above it, or else at the top. */
export function useScrollToCurrent(box: RefObject<HTMLDivElement | null>, ci: number, keepPrevious = true) {
  useLayoutEffect(() => {
    const paper = box.current
    // .paper.long / .paper.mid are positioned, so word offsets are relative to the box
    const word = paper?.querySelector('.cur')?.closest<HTMLElement>('.w')
    if (!paper || !word) return
    const first = (paper.firstElementChild as HTMLElement).offsetTop
    if (!keepPrevious) { paper.scrollTop = word.offsetTop - first; return }
    let prev: HTMLElement | null = word
    while (prev && prev.offsetTop >= word.offsetTop) prev = prev.previousElementSibling as HTMLElement | null
    paper.scrollTop = prev ? prev.offsetTop - first : 0
  }, [box, ci, keepPrevious])
}
