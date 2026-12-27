

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export type World = {
  id: string
  n: string
  title: string
  bg: string
  text: string
  accent: string
}

export const WORLDS: World[] = [
  { id: 'hero', n: '', title: 'Overture', bg: '#0e100f', text: '#fffce1', accent: '#b08d57' },

  { id: 'leap', n: '01', title: 'The Leap', bg: '#0a0e1e', text: '#fbfbfc', accent: '#00fcfd' },
  { id: 'summer', n: '02', title: 'Summer', bg: '#30312d', text: '#f1f1ea', accent: '#ffc2ae' },
  { id: 'speak', n: '03', title: 'Speak or die', bg: '#0c1512', text: '#f1f1ea', accent: '#ffce91' },

  { id: 'counterweight', n: '04', title: 'The Counterweight', bg: '#0f0a16', text: '#fffce1', accent: '#cfa9e8' },
  { id: 'sapere', n: '05', title: 'Sapere aude', bg: '#0e100f', text: '#fffce1', accent: '#b08d57' },

  { id: 'work', n: '06', title: 'Work', bg: '#14150f', text: '#fffce1', accent: '#b08d57' },
  { id: 'questions', n: '07', title: 'Questions', bg: '#101210', text: '#fffce1', accent: '#b08d57' },
  { id: 'contact', n: '08', title: 'Contact', bg: '#0b0c0b', text: '#fffce1', accent: '#b08d57' },
  { id: 'signature', n: '09', title: 'Signature', bg: '#0e100f', text: '#fffce1', accent: '#b08d57' },
]

const palettes = new Map<string, (t: number) => string>()
function background(a: World, b: World, t: number) {
  if (a === b) return a.bg
  const key = a.bg + b.bg
  let blend = palettes.get(key)
  if (!blend) {
    blend = gsap.utils.interpolate(a.bg, b.bg)
    palettes.set(key, blend)
  }
  return blend(t)
}

// Only the body paints the background. Keep the changing RGB value out of
// the inherited variables so it doesn't invalidate every section on scroll.
export function applyWorld(a: World, b: World, t: number): void {
  const root = document.documentElement.style
  document.body.style.backgroundColor = background(a, b, t)
  for (const key of ['text', 'accent'] as const) {
    const color = a[key] === b[key] ? a[key] : String(gsap.utils.interpolate(a[key], b[key], t))
    const cssVar = '--' + key
    if (root.getPropertyValue(cssVar) !== color) root.setProperty(cssVar, color)
  }
}

export function setWorld(w: World): void {
  applyWorld(w, w, 0)
}

export function getWorld(id: string): World | undefined {
  return WORLDS.find((w) => w.id === id)
}

export function eyebrow(id: string, titleOverride?: string): string {
  const w = getWorld(id)
  if (!w) return ''
  const title = titleOverride ?? w.title
  return w.n ? `${w.n} — ${title}` : title
}

export function ambient(
  target: gsap.TweenTarget,
  vars: gsap.TweenVars = {},
  duration = 7,
): gsap.core.Tween | null {
  if (prefersReducedMotion) return null
  const list = Array.isArray(target) ? target : [target]
  if (list.length === 0 || list[0] === undefined || list[0] === null) return null
  return gsap.to(target, {
    ...vars,
    duration,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })
}

export { gsap, ScrollTrigger, useGSAP }
