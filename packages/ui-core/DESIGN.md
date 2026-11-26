---
version: alpha
name: "slotform"
description: "The design contract both Slotform UI plugins render: the approved token sheet behind six knobs, the platform-invariant matrices, and the component roster."
colors:
  primary: "{colors.accent}"
  canvas: "oklch(0.974 0.002 264)"
  surface: "oklch(1 0 0)"
  group: "oklch(0.947 0.004 264)"
  band: "oklch(1 0 0)"
  raised: "oklch(1 0 0)"
  edge: "oklch(0.915 0.004 264)"
  edge-raised: "oklch(0.915 0.004 264)"
  edge-strong: "oklch(0.59 0.012 264)"
  grid: "oklch(0.843 0.004 264)"
  scrim: "oklch(0.2 0.01 264 / 0.45)"
  ink-body: "oklch(0.2 0.008 264)"
  ink-meta: "oklch(0.45 0.012 264)"
  ink-mark: "oklch(0.61 0.01 264)"
  accent: "oklch(0.52 0.19 264)"
  on-accent: "oklch(1 0 0)"
  accent-soft: "oklch(0.95 0.023 264)"
  accent-ink: "oklch(0.505 0.19 264)"
  accent-edge: "oklch(0.728 0.107 264)"
  ok: "oklch(0.49 0.129 150)"
  ok-soft: "oklch(0.965 0.04 150)"
  ok-edge: "oklch(0.728 0.085 150)"
  warn: "oklch(0.48 0.099 70)"
  warn-soft: "oklch(0.965 0.036 85)"
  warn-edge: "oklch(0.722 0.067 73.984)"
  danger: "oklch(0.515 0.19 25)"
  danger-soft: "oklch(0.965 0.016 20)"
  danger-edge: "oklch(0.74 0.103 24.612)"
  neutral-soft: "oklch(0.92 0.012 264)"
  chip-red: "oklch(0.56 0.2 25)"
  chip-red-soft: "oklch(0.945 0.026 25)"
  chip-red-ink: "oklch(0.42 0.1 25)"
  chip-amber: "oklch(0.62 0.127 85)"
  chip-amber-soft: "oklch(0.945 0.035 85)"
  chip-amber-ink: "oklch(0.42 0.085 85)"
  chip-green: "oklch(0.5 0.154 145)"
  chip-green-soft: "oklch(0.945 0.035 145)"
  chip-green-ink: "oklch(0.42 0.1 145)"
  chip-teal: "oklch(0.61 0.102 195)"
  chip-teal-soft: "oklch(0.945 0.035 195)"
  chip-teal-ink: "oklch(0.42 0.07 195)"
  chip-violet: "oklch(0.51 0.2 305)"
  chip-violet-soft: "oklch(0.945 0.032 305)"
  chip-violet-ink: "oklch(0.42 0.1 305)"
  chip-pink: "oklch(0.51 0.2 350)"
  chip-pink-soft: "oklch(0.945 0.031 350)"
  chip-pink-ink: "oklch(0.42 0.1 350)"
  chip-neutral-soft: "oklch(0.2 0.008 264 / 0.08)"
  chip-neutral-ink: "oklch(0.2 0.008 264)"
  chart-red: "oklch(0.63 0.12 25)"
  chart-amber: "oklch(0.62 0.078 85)"
  chart-green: "oklch(0.61 0.092 145)"
  chart-teal: "oklch(0.61 0.061 195)"
  chart-violet: "oklch(0.63 0.12 305)"
  chart-pink: "oklch(0.63 0.12 350)"
  chart-neutral: "oklch(0.62 0.012 264)"
  avatar-1: "oklch(0.88 0.062 20)"
  avatar-1-ink: "oklch(0.38 0.1 20)"
  avatar-2: "oklch(0.88 0.07 60)"
  avatar-2-ink: "oklch(0.38 0.088 60)"
  avatar-3: "oklch(0.88 0.07 100)"
  avatar-3-ink: "oklch(0.38 0.078 100)"
  avatar-4: "oklch(0.88 0.07 150)"
  avatar-4-ink: "oklch(0.38 0.1 150)"
  avatar-5: "oklch(0.88 0.07 190)"
  avatar-5-ink: "oklch(0.38 0.064 190)"
  avatar-6: "oklch(0.88 0.07 230)"
  avatar-6-ink: "oklch(0.38 0.074 230)"
  avatar-7: "oklch(0.88 0.057 270)"
  avatar-7-ink: "oklch(0.38 0.1 270)"
  avatar-8: "oklch(0.88 0.07 320)"
  avatar-8-ink: "oklch(0.38 0.1 320)"
  wash-hover: "oklch(0.2 0.008 264 / 0.05)"
  wash-press: "oklch(0.2 0.008 264 / 0.08)"
  wash-selected: "oklch(0.2 0.008 264 / 0.11)"
  wash-selected-hover: "oklch(0.2 0.008 264 / 0.15)"
  skeleton: "oklch(0.2 0.008 264 / 0.09)"
  fill-disabled: "oklch(0.2 0.008 264 / 0.06)"
  fill-neutral: "oklch(0.2 0.008 264 / 0.08)"
  fill-badge: "oklch(0.45 0.012 264 / 0.1)"
  ring: "oklch(0.505 0.19 264)"
  selected-outline: "oklch(0.505 0.19 264)"
  edge-hover: "oklch(0.59 0.012 264)"
  edge-error: "oklch(0.515 0.19 25)"
  ink-error: "oklch(0.515 0.19 25)"
  ink-disabled: "oklch(0.665 0.01 264)"
  act-accent: "oklch(0.52 0.19 264)"
  on-act-accent: "oklch(1 0 0)"
  act-accent-hover: "oklch(0.458 0.167 264)"
  act-accent-press: "oklch(0.406 0.148 264)"
  act-accent-pending: "oklch(0.664 0.133 264)"
  act-danger: "oklch(0.515 0.19 25)"
  on-act-danger: "oklch(1 0 0)"
  act-danger-hover: "oklch(0.453 0.167 25)"
  act-danger-press: "oklch(0.402 0.148 25)"
  act-danger-pending: "oklch(0.661 0.133 25)"
  switch-off: "oklch(0.59 0.012 264)"
  switch-off-hover: "oklch(0.532 0.011 264)"
  toggle-on: "oklch(0.52 0.19 264)"
  toggle-on-hover: "oklch(0.458 0.167 264)"
  switch-thumb: "oklch(1 0 0)"
  qr-tile: "oklch(1 0 0)"
  qr-ink: "oklch(0.2 0.008 264)"
  canvas-dark: "oklch(0.16 0.005 264)"
  surface-dark: "oklch(0.207 0.006 264)"
  group-dark: "oklch(0.25 0.007 264)"
  band-dark: "oklch(0.207 0.006 264)"
  raised-dark: "oklch(0.25 0.007 264)"
  edge-dark: "oklch(0.298 0.008 264)"
  edge-raised-dark: "oklch(0.332 0.008 264)"
  edge-strong-dark: "oklch(0.585 0.01 264)"
  grid-dark: "oklch(0.315 0.008 264)"
  scrim-dark: "oklch(0 0 0 / 0.5)"
  ink-body-dark: "oklch(0.97 0.002 264)"
  ink-meta-dark: "oklch(0.76 0.01 264)"
  ink-mark-dark: "oklch(0.575 0.01 264)"
  accent-dark: "oklch(0.54 0.19 264)"
  on-accent-dark: "oklch(1 0 0)"
  accent-soft-dark: "oklch(0.29 0.06 264)"
  accent-ink-dark: "oklch(0.72 0.13 264)"
  accent-edge-dark: "oklch(0.505 0.095 264)"
  ok-dark: "oklch(0.66 0.17 150)"
  ok-soft-dark: "oklch(0.28 0.05 150)"
  ok-edge-dark: "oklch(0.47 0.11 150)"
  warn-dark: "oklch(0.75 0.15 80)"
  warn-soft-dark: "oklch(0.25 0.035 75)"
  warn-edge-dark: "oklch(0.5 0.092 79.055)"
  danger-dark: "oklch(0.71 0.178 25)"
  danger-soft-dark: "oklch(0.25 0.04 25)"
  danger-edge-dark: "oklch(0.48 0.109 25)"
  neutral-soft-dark: "oklch(0.33 0.012 264)"
  chip-red-dark: "oklch(0.75 0.147 25)"
  chip-red-soft-dark: "oklch(0.3 0.05 25)"
  chip-red-ink-dark: "oklch(0.87 0.068 25)"
  chip-amber-dark: "oklch(0.75 0.15 85)"
  chip-amber-soft-dark: "oklch(0.3 0.05 85)"
  chip-amber-ink-dark: "oklch(0.87 0.08 85)"
  chip-green-dark: "oklch(0.6 0.185 145)"
  chip-green-soft-dark: "oklch(0.3 0.05 145)"
  chip-green-ink-dark: "oklch(0.87 0.08 145)"
  chip-teal-dark: "oklch(0.71 0.118 195)"
  chip-teal-soft-dark: "oklch(0.3 0.05 195)"
  chip-teal-ink-dark: "oklch(0.87 0.08 195)"
  chip-violet-dark: "oklch(0.65 0.2 305)"
  chip-violet-soft-dark: "oklch(0.3 0.05 305)"
  chip-violet-ink-dark: "oklch(0.87 0.078 305)"
  chip-pink-dark: "oklch(0.6 0.2 350)"
  chip-pink-soft-dark: "oklch(0.3 0.05 350)"
  chip-pink-ink-dark: "oklch(0.87 0.08 350)"
  chip-neutral-soft-dark: "oklch(0.97 0.002 264 / 0.08)"
  chip-neutral-ink-dark: "oklch(0.97 0.002 264)"
  chart-red-dark: "oklch(0.55 0.088 25)"
  chart-amber-dark: "oklch(0.54 0.09 85)"
  chart-green-dark: "oklch(0.53 0.111 145)"
  chart-teal-dark: "oklch(0.53 0.071 195)"
  chart-violet-dark: "oklch(0.55 0.12 305)"
  chart-pink-dark: "oklch(0.555 0.12 350)"
  chart-neutral-dark: "oklch(0.57 0.01 264)"
  avatar-1-dark: "oklch(0.4 0.08 20)"
  avatar-1-ink-dark: "oklch(0.92 0.04 20)"
  avatar-2-dark: "oklch(0.4 0.08 60)"
  avatar-2-ink-dark: "oklch(0.92 0.05 60)"
  avatar-3-dark: "oklch(0.4 0.08 100)"
  avatar-3-ink-dark: "oklch(0.92 0.05 100)"
  avatar-4-dark: "oklch(0.4 0.08 150)"
  avatar-4-ink-dark: "oklch(0.92 0.05 150)"
  avatar-5-dark: "oklch(0.4 0.068 190)"
  avatar-5-ink-dark: "oklch(0.92 0.05 190)"
  avatar-6-dark: "oklch(0.4 0.078 230)"
  avatar-6-ink-dark: "oklch(0.92 0.047 230)"
  avatar-7-dark: "oklch(0.4 0.08 270)"
  avatar-7-ink-dark: "oklch(0.92 0.037 270)"
  avatar-8-dark: "oklch(0.4 0.08 320)"
  avatar-8-ink-dark: "oklch(0.92 0.05 320)"
  wash-hover-dark: "oklch(0.97 0.002 264 / 0.05)"
  wash-press-dark: "oklch(0.97 0.002 264 / 0.08)"
  wash-selected-dark: "oklch(0.97 0.002 264 / 0.11)"
  wash-selected-hover-dark: "oklch(0.97 0.002 264 / 0.15)"
  skeleton-dark: "oklch(0.97 0.002 264 / 0.09)"
  fill-disabled-dark: "oklch(0.97 0.002 264 / 0.06)"
  fill-neutral-dark: "oklch(0.97 0.002 264 / 0.08)"
  fill-badge-dark: "oklch(0.76 0.01 264 / 0.1)"
  ring-dark: "oklch(0.72 0.13 264)"
  selected-outline-dark: "oklch(0.72 0.13 264)"
  edge-hover-dark: "oklch(0.585 0.01 264)"
  edge-error-dark: "oklch(0.71 0.178 25)"
  ink-error-dark: "oklch(0.71 0.178 25)"
  ink-disabled-dark: "oklch(0.506 0.01 264)"
  act-accent-dark: "oklch(0.54 0.19 264)"
  on-act-accent-dark: "oklch(1 0 0)"
  act-accent-hover-dark: "oklch(0.475 0.167 264)"
  act-accent-press-dark: "oklch(0.421 0.148 264)"
  act-accent-pending-dark: "oklch(0.426 0.134 264)"
  act-danger-dark: "oklch(0.5 0.17 25)"
  on-act-danger-dark: "oklch(1 0 0)"
  act-danger-hover-dark: "oklch(0.44 0.15 25)"
  act-danger-press-dark: "oklch(0.39 0.133 25)"
  act-danger-pending-dark: "oklch(0.398 0.118 24.377)"
  switch-off-dark: "oklch(0.585 0.01 264)"
  switch-off-hover-dark: "oklch(0.643 0.009 264)"
  toggle-on-dark: "oklch(0.54 0.19 264)"
  toggle-on-hover-dark: "oklch(0.595 0.167 264)"
  switch-thumb-dark: "oklch(1 0 0)"
  qr-tile-dark: "oklch(1 0 0)"
  qr-ink-dark: "oklch(0.2 0.008 264)"
typography:
  display:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 500
    lineHeight: "40px"
    letterSpacing: "-0.02em"
  figure:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: "28px"
  title:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 500
    lineHeight: "26px"
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "20px"
  body:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  meta:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "18px"
  caption:
    fontFamily: "\"IBM Plex Sans\", \"IBM Plex Sans Fallback\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "18px"
    letterSpacing: "0.01em"
  code:
    fontFamily: "\"IBM Plex Mono\", \"IBM Plex Mono Fallback\", ui-monospace, \"SFMono-Regular\", Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "18px"
rounded:
  chip: "6px"
  badge: "5px"
  control: "6px"
  row: "6px"
  card: "8px"
  popover: "8px"
  sheet: "8px"
  full: "9999px"
spacing:
  gap: "6px"
  badge: "4px"
  pad: "12px"
  stack: "16px"
  section: "24px"
  page: "24px"
  control: "32px"
  target: "28px"
  row: "32px"
  line-body: "20px"
  hairline: "1px"
  icon-meta: "14px"
  icon: "16px"
  icon-control: "18px"
  dot: "7px"
  figures: "29px"
  measure: "453px"
components:
  text-display:
    typography: "{typography.display}"
    textColor: "{colors.ink-body}"
  text-display-dark:
    typography: "{typography.display}"
    textColor: "{colors.ink-body-dark}"
  text-figure:
    typography: "{typography.figure}"
    textColor: "{colors.ink-body}"
  text-figure-dark:
    typography: "{typography.figure}"
    textColor: "{colors.ink-body-dark}"
  text-title:
    typography: "{typography.title}"
    textColor: "{colors.ink-body}"
  text-title-dark:
    typography: "{typography.title}"
    textColor: "{colors.ink-body-dark}"
  text-heading:
    typography: "{typography.heading}"
    textColor: "{colors.ink-body}"
  text-heading-dark:
    typography: "{typography.heading}"
    textColor: "{colors.ink-body-dark}"
  text-body:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  text-body-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  text-meta:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  text-meta-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  text-caption:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  text-caption-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  text-code:
    typography: "{typography.code}"
    textColor: "{colors.ink-body}"
  text-code-dark:
    typography: "{typography.code}"
    textColor: "{colors.ink-body-dark}"
  icon-meta:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
  icon-body:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
  icon-control:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
  button-primary:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-accent}"
    textColor: "{colors.on-act-accent}"
    height: "{spacing.control}"
  button-primary-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-accent-dark}"
    textColor: "{colors.on-act-accent-dark}"
    height: "{spacing.control}"
  button-danger:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-danger}"
    textColor: "{colors.on-act-danger}"
    height: "{spacing.control}"
  button-danger-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-danger-dark}"
    textColor: "{colors.on-act-danger-dark}"
    height: "{spacing.control}"
  button-secondary:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-body}"
    height: "{spacing.control}"
  button-secondary-dark:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-body-dark}"
    height: "{spacing.control}"
  button-destructive:
    rounded: "{rounded.control}"
    textColor: "{colors.danger}"
    height: "{spacing.control}"
  button-destructive-dark:
    rounded: "{rounded.control}"
    textColor: "{colors.danger-dark}"
    height: "{spacing.control}"
  button-quiet:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-meta}"
    height: "{spacing.control}"
  button-quiet-dark:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-meta-dark}"
    height: "{spacing.control}"
  button-body:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-accent}"
    textColor: "{colors.on-act-accent}"
    height: "{spacing.control}"
  button-body-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-accent-dark}"
    textColor: "{colors.on-act-accent-dark}"
    height: "{spacing.control}"
  button-field:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-accent}"
    textColor: "{colors.on-act-accent}"
    height: "{spacing.control}"
  button-field-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.act-accent-dark}"
    textColor: "{colors.on-act-accent-dark}"
    height: "{spacing.control}"
  button-label-primary:
    typography: "{typography.body}"
    textColor: "{colors.on-act-accent}"
  button-label-primary-dark:
    typography: "{typography.body}"
    textColor: "{colors.on-act-accent-dark}"
  button-label-danger:
    typography: "{typography.body}"
    textColor: "{colors.on-act-danger}"
  button-label-danger-dark:
    typography: "{typography.body}"
    textColor: "{colors.on-act-danger-dark}"
  button-label-secondary:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  button-label-secondary-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  button-label-destructive:
    typography: "{typography.body}"
    textColor: "{colors.danger}"
  button-label-destructive-dark:
    typography: "{typography.body}"
    textColor: "{colors.danger-dark}"
  button-label-quiet:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  button-label-quiet-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  icon-button-body:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-meta}"
    height: "{spacing.control}"
    width: "{spacing.control}"
  icon-button-body-dark:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-meta-dark}"
    height: "{spacing.control}"
    width: "{spacing.control}"
  icon-button-field:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-meta}"
    height: "{spacing.control}"
    width: "{spacing.control}"
  icon-button-field-dark:
    rounded: "{rounded.control}"
    textColor: "{colors.ink-meta-dark}"
    height: "{spacing.control}"
    width: "{spacing.control}"
  link-inline:
    textColor: "{colors.accent-ink}"
  link-inline-dark:
    textColor: "{colors.accent-ink-dark}"
  link-standalone:
    textColor: "{colors.accent-ink}"
  link-standalone-dark:
    textColor: "{colors.accent-ink-dark}"
  avatar-1:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-1}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-1-ink}"
  avatar-1-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-1-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-1-ink-dark}"
  avatar-2:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-2}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-2-ink}"
  avatar-2-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-2-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-2-ink-dark}"
  avatar-3:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-3}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-3-ink}"
  avatar-3-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-3-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-3-ink-dark}"
  avatar-4:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-4}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-4-ink}"
  avatar-4-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-4-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-4-ink-dark}"
  avatar-5:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-5}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-5-ink}"
  avatar-5-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-5-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-5-ink-dark}"
  avatar-6:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-6}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-6-ink}"
  avatar-6-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-6-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-6-ink-dark}"
  avatar-7:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-7}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-7-ink}"
  avatar-7-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-7-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-7-ink-dark}"
  avatar-8:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-8}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-8-ink}"
  avatar-8-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.avatar-8-dark}"
    typography: "{typography.caption}"
    textColor: "{colors.avatar-8-ink-dark}"
  status-dot-active:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.accent-ink}"
  status-dot-active-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.accent-ink-dark}"
  status-dot-waiting:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ink-meta}"
  status-dot-waiting-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ink-meta-dark}"
  status-dot-done:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ok}"
  status-dot-done-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ok-dark}"
  status-dot-attention:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-amber}"
  status-dot-attention-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-amber-dark}"
  status-dot-failed:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.danger}"
  status-dot-failed-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.danger-dark}"
  status-dot-idle:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
  state-chip-active:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-ink}"
  state-chip-active-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.accent-soft-dark}"
    textColor: "{colors.accent-ink-dark}"
  state-chip-waiting:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.neutral-soft}"
    textColor: "{colors.ink-meta}"
  state-chip-waiting-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.neutral-soft-dark}"
    textColor: "{colors.ink-meta-dark}"
  state-chip-running:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-ink}"
  state-chip-running-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.accent-soft-dark}"
    textColor: "{colors.accent-ink-dark}"
  state-chip-done:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
  state-chip-done-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ok-soft-dark}"
    textColor: "{colors.ok-dark}"
  state-chip-attention:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.warn-soft}"
    textColor: "{colors.warn}"
  state-chip-attention-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.warn-soft-dark}"
    textColor: "{colors.warn-dark}"
  state-chip-failed:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
  state-chip-failed-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.danger-soft-dark}"
    textColor: "{colors.danger-dark}"
  state-chip-idle:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.neutral-soft}"
    textColor: "{colors.ink-meta}"
  state-chip-idle-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.neutral-soft-dark}"
    textColor: "{colors.ink-meta-dark}"
  change-mark-added:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.ok}"
  change-mark-added-dark:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.ok-dark}"
  change-mark-changed:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.warn}"
  change-mark-changed-dark:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.warn-dark}"
  change-mark-removed:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.danger}"
  change-mark-removed-dark:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.danger-dark}"
  change-mark-unchanged:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.ink-meta}"
  change-mark-unchanged-dark:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.ink-meta-dark}"
  change-mark-stale:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.warn}"
  change-mark-stale-dark:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
    textColor: "{colors.warn-dark}"
  chip-none:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.surface}"
  chip-none-dark:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.surface-dark}"
  chip-remove:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.surface}"
  chip-remove-dark:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.surface-dark}"
  chip-edge:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.surface}"
  chip-edge-dark:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.surface-dark}"
  chip-soft:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.chip-neutral-soft}"
  chip-soft-dark:
    rounded: "{rounded.chip}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.chip-neutral-soft-dark}"
  chip-dot-red:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-red}"
  chip-dot-red-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-red-dark}"
  chip-dot-amber:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-amber}"
  chip-dot-amber-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-amber-dark}"
  chip-dot-green:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-green}"
  chip-dot-green-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-green-dark}"
  chip-dot-teal:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-teal}"
  chip-dot-teal-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-teal-dark}"
  chip-dot-violet:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-violet}"
  chip-dot-violet-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-violet-dark}"
  chip-dot-pink:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-pink}"
  chip-dot-pink-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.chip-pink-dark}"
  field-none:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  field-none-dark:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  field-act:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  field-act-dark:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  field-rest:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  field-rest-dark:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  field-error:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  field-error-dark:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  field-value-text:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  field-value-text-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  field-value-code:
    typography: "{typography.code}"
    textColor: "{colors.ink-body}"
  field-value-code-dark:
    typography: "{typography.code}"
    textColor: "{colors.ink-body-dark}"
  field-value-search:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  field-value-search-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  text-area-rest:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  text-area-rest-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  text-area-error:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  text-area-error-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  text-area-budget-rest:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  text-area-budget-rest-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  text-area-budget-error:
    typography: "{typography.caption}"
    textColor: "{colors.ink-error}"
  text-area-budget-error-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-error-dark}"
  otp-box-rest:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  otp-box-rest-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  otp-box-error:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  otp-box-error-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  switch-off:
    height: "{spacing.icon-control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.switch-off}"
  switch-off-dark:
    height: "{spacing.icon-control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.switch-off-dark}"
  switch-on:
    height: "{spacing.icon-control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.toggle-on}"
  switch-on-dark:
    height: "{spacing.icon-control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.toggle-on-dark}"
  switch-thumb-off:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.switch-thumb}"
  switch-thumb-off-dark:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.switch-thumb-dark}"
  switch-thumb-on:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.switch-thumb}"
  switch-thumb-on-dark:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.switch-thumb-dark}"
  checkbox-unchecked:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.surface}"
  checkbox-unchecked-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.surface-dark}"
  checkbox-checked:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.toggle-on}"
  checkbox-checked-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.toggle-on-dark}"
  checkbox-mixed:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.toggle-on}"
  checkbox-mixed-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.toggle-on-dark}"
  option-radio-unchecked:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.full}"
  option-radio-checked:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.full}"
  row-rest:
    rounded: "{rounded.row}"
  row-highlighted:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-hover}"
  row-highlighted-dark:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-hover-dark}"
  row-pressed:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-press}"
  row-pressed-dark:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-press-dark}"
  row-selected:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-selected}"
  row-selected-dark:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-selected-dark}"
  row-selected-hover:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-selected-hover}"
  row-selected-hover-dark:
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-selected-hover-dark}"
  row-title-name:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  row-title-name-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  row-title-dim:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  row-title-dim-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  row-step-running:
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  row-step-running-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  row-step-rest:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  row-step-rest-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  row-mark-red:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-red-soft}"
    textColor: "{colors.chip-red-ink}"
  row-mark-red-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-red-soft-dark}"
    textColor: "{colors.chip-red-ink-dark}"
  row-mark-amber:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-amber-soft}"
    textColor: "{colors.chip-amber-ink}"
  row-mark-amber-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-amber-soft-dark}"
    textColor: "{colors.chip-amber-ink-dark}"
  row-mark-green:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-green-soft}"
    textColor: "{colors.chip-green-ink}"
  row-mark-green-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-green-soft-dark}"
    textColor: "{colors.chip-green-ink-dark}"
  row-mark-teal:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-teal-soft}"
    textColor: "{colors.chip-teal-ink}"
  row-mark-teal-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-teal-soft-dark}"
    textColor: "{colors.chip-teal-ink-dark}"
  row-mark-violet:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-violet-soft}"
    textColor: "{colors.chip-violet-ink}"
  row-mark-violet-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-violet-soft-dark}"
    textColor: "{colors.chip-violet-ink-dark}"
  row-mark-pink:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-pink-soft}"
    textColor: "{colors.chip-pink-ink}"
  row-mark-pink-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-pink-soft-dark}"
    textColor: "{colors.chip-pink-ink-dark}"
  row-mark-neutral:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-neutral-soft}"
    textColor: "{colors.chip-neutral-ink}"
  row-mark-neutral-dark:
    height: "{spacing.icon-control}"
    width: "{spacing.icon-control}"
    rounded: "{rounded.chip}"
    typography: "{typography.caption}"
    backgroundColor: "{colors.chip-neutral-soft-dark}"
    textColor: "{colors.chip-neutral-ink-dark}"
  line-box-body:
    typography: "{typography.body}"
  line-box-meta:
    typography: "{typography.meta}"
  line-box-title:
    typography: "{typography.title}"
  line-box-heading:
    typography: "{typography.heading}"
  line-box-code:
    typography: "{typography.code}"
  line-box-figure:
    typography: "{typography.figure}"
  line-box-display:
    typography: "{typography.display}"
  table-row-highlighted:
    backgroundColor: "{colors.wash-hover}"
  table-row-highlighted-dark:
    backgroundColor: "{colors.wash-hover-dark}"
  table-row-pressed:
    backgroundColor: "{colors.wash-press}"
  table-row-pressed-dark:
    backgroundColor: "{colors.wash-press-dark}"
  table-row-selected:
    backgroundColor: "{colors.wash-selected}"
  table-row-selected-dark:
    backgroundColor: "{colors.wash-selected-dark}"
  table-row-selected-hover:
    backgroundColor: "{colors.wash-selected-hover}"
  table-row-selected-hover-dark:
    backgroundColor: "{colors.wash-selected-hover-dark}"
  table-head-highlighted:
    backgroundColor: "{colors.wash-hover}"
  table-head-highlighted-dark:
    backgroundColor: "{colors.wash-hover-dark}"
  table-head-pressed:
    backgroundColor: "{colors.wash-press}"
  table-head-pressed-dark:
    backgroundColor: "{colors.wash-press-dark}"
  table-head-label-none:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  table-head-label-none-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  table-head-label-sorted:
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  table-head-label-sorted-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  table-frozen-cell-highlighted:
    backgroundColor: "{colors.wash-hover}"
  table-frozen-cell-highlighted-dark:
    backgroundColor: "{colors.wash-hover-dark}"
  table-frozen-cell-pressed:
    backgroundColor: "{colors.wash-press}"
  table-frozen-cell-pressed-dark:
    backgroundColor: "{colors.wash-press-dark}"
  table-frozen-cell-selected:
    backgroundColor: "{colors.wash-selected}"
  table-frozen-cell-selected-dark:
    backgroundColor: "{colors.wash-selected-dark}"
  table-frozen-cell-selected-hover:
    backgroundColor: "{colors.wash-selected-hover}"
  table-frozen-cell-selected-hover-dark:
    backgroundColor: "{colors.wash-selected-hover-dark}"
  table-change-value-before:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  table-change-value-before-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  table-change-value-after:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  table-change-value-after-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  table-change-value-added:
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ink-body}"
  table-change-value-added-dark:
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ok-soft-dark}"
    textColor: "{colors.ink-body-dark}"
  table-change-value-removed:
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.ink-body}"
  table-change-value-removed-dark:
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.danger-soft-dark}"
    textColor: "{colors.ink-body-dark}"
  segment-idle:
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    textColor: "{colors.ink-meta}"
    typography: "{typography.body}"
  segment-idle-dark:
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    textColor: "{colors.ink-meta-dark}"
    typography: "{typography.body}"
  segment-selected:
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    textColor: "{colors.ink-body}"
    typography: "{typography.body}"
  segment-selected-dark:
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    textColor: "{colors.ink-body-dark}"
    typography: "{typography.body}"
  picker-bar:
    textColor: "{colors.ink-meta}"
  picker-bar-dark:
    textColor: "{colors.ink-meta-dark}"
  picker-row:
    textColor: "{colors.ink-meta}"
  picker-row-dark:
    textColor: "{colors.ink-meta-dark}"
  picker-pill:
    textColor: "{colors.ink-mark}"
  picker-pill-dark:
    textColor: "{colors.ink-mark-dark}"
  rule-arrow-set:
    textColor: "{colors.ink-meta}"
  rule-arrow-set-dark:
    textColor: "{colors.ink-meta-dark}"
  rule-arrow-unset:
    textColor: "{colors.ink-disabled}"
  rule-arrow-unset-dark:
    textColor: "{colors.ink-disabled-dark}"
  banner-active:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.accent-soft}"
  banner-active-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.accent-soft-dark}"
  banner-waiting:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.chip-neutral-soft}"
  banner-waiting-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.chip-neutral-soft-dark}"
  banner-done:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.ok-soft}"
  banner-done-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.ok-soft-dark}"
  banner-attention:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.warn-soft}"
  banner-attention-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.warn-soft-dark}"
  banner-failed:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.danger-soft}"
  banner-failed-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.danger-soft-dark}"
  banner-running:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.accent-soft}"
  banner-running-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.accent-soft-dark}"
  banner-idle:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.chip-neutral-soft}"
  banner-idle-dark:
    rounded: "{rounded.control}"
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.chip-neutral-soft-dark}"
  banner-glyph-active:
    textColor: "{colors.accent-ink}"
  banner-glyph-active-dark:
    textColor: "{colors.accent-ink-dark}"
  banner-glyph-waiting:
    textColor: "{colors.ink-meta}"
  banner-glyph-waiting-dark:
    textColor: "{colors.ink-meta-dark}"
  banner-glyph-done:
    textColor: "{colors.ok}"
  banner-glyph-done-dark:
    textColor: "{colors.ok-dark}"
  banner-glyph-attention:
    textColor: "{colors.warn}"
  banner-glyph-attention-dark:
    textColor: "{colors.warn-dark}"
  banner-glyph-failed:
    textColor: "{colors.danger}"
  banner-glyph-failed-dark:
    textColor: "{colors.danger-dark}"
  banner-glyph-running:
    textColor: "{colors.accent-ink}"
  banner-glyph-running-dark:
    textColor: "{colors.accent-ink-dark}"
  banner-glyph-idle:
    textColor: "{colors.ink-meta}"
  banner-glyph-idle-dark:
    textColor: "{colors.ink-meta-dark}"
  toast-state-active:
    textColor: "{colors.accent-ink}"
  toast-state-active-dark:
    textColor: "{colors.accent-ink-dark}"
  toast-state-running:
    textColor: "{colors.accent-ink}"
  toast-state-running-dark:
    textColor: "{colors.accent-ink-dark}"
  toast-state-waiting:
    textColor: "{colors.ink-meta}"
  toast-state-waiting-dark:
    textColor: "{colors.ink-meta-dark}"
  toast-state-idle:
    textColor: "{colors.ink-meta}"
  toast-state-idle-dark:
    textColor: "{colors.ink-meta-dark}"
  toast-state-done:
    textColor: "{colors.ok}"
  toast-state-done-dark:
    textColor: "{colors.ok-dark}"
  toast-state-attention:
    textColor: "{colors.warn}"
  toast-state-attention-dark:
    textColor: "{colors.warn-dark}"
  toast-state-failed:
    textColor: "{colors.danger}"
  toast-state-failed-dark:
    textColor: "{colors.danger-dark}"
  menu-sheet:
    padding: "{spacing.gap}"
  menu-label-destructive:
    textColor: "{colors.danger}"
  menu-label-destructive-dark:
    textColor: "{colors.danger-dark}"
  prose-marker-bullet:
    width: "{spacing.icon}"
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  prose-marker-bullet-dark:
    width: "{spacing.icon}"
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  prose-marker-ordered:
    width: "{spacing.icon}"
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  prose-marker-ordered-dark:
    width: "{spacing.icon}"
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  prose-diff-run-added:
    backgroundColor: "{colors.ok-soft}"
  prose-diff-run-added-dark:
    backgroundColor: "{colors.ok-soft-dark}"
  prose-diff-run-removed:
    backgroundColor: "{colors.danger-soft}"
  prose-diff-run-removed-dark:
    backgroundColor: "{colors.danger-soft-dark}"
  code-text-none:
    padding: "{spacing.pad}"
  diff-line-context:
    typography: "{typography.code}"
    textColor: "{colors.ink-body}"
  diff-line-context-dark:
    typography: "{typography.code}"
    textColor: "{colors.ink-body-dark}"
  diff-line-added:
    typography: "{typography.code}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.ok-soft}"
  diff-line-added-dark:
    typography: "{typography.code}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.ok-soft-dark}"
  diff-line-removed:
    typography: "{typography.code}"
    textColor: "{colors.ink-body}"
    backgroundColor: "{colors.danger-soft}"
  diff-line-removed-dark:
    typography: "{typography.code}"
    textColor: "{colors.ink-body-dark}"
    backgroundColor: "{colors.danger-soft-dark}"
  diff-line-elided:
    typography: "{typography.code}"
    backgroundColor: "{colors.group}"
    textColor: "{colors.ink-meta}"
  diff-line-elided-dark:
    typography: "{typography.code}"
    backgroundColor: "{colors.group-dark}"
    textColor: "{colors.ink-meta-dark}"
  file-path-part-directory:
    textColor: "{colors.ink-meta}"
  file-path-part-directory-dark:
    textColor: "{colors.ink-meta-dark}"
  file-path-part-name:
    textColor: "{colors.ink-body}"
  file-path-part-name-dark:
    textColor: "{colors.ink-body-dark}"
  file-count-added:
    width: "{spacing.figures}"
    textColor: "{colors.ok}"
  file-count-added-dark:
    width: "{spacing.figures}"
    textColor: "{colors.ok-dark}"
  file-count-removed:
    width: "{spacing.figures}"
    textColor: "{colors.danger}"
  file-count-removed-dark:
    width: "{spacing.figures}"
    textColor: "{colors.danger-dark}"
  message-system:
    height: "{spacing.target}"
  meter-fill-under:
    backgroundColor: "{colors.ink-meta}"
  meter-fill-under-dark:
    backgroundColor: "{colors.ink-meta-dark}"
  meter-fill-near:
    backgroundColor: "{colors.chip-amber}"
  meter-fill-near-dark:
    backgroundColor: "{colors.chip-amber-dark}"
  meter-fill-over:
    backgroundColor: "{colors.danger}"
  meter-fill-over-dark:
    backgroundColor: "{colors.danger-dark}"
  meter-fill-met:
    backgroundColor: "{colors.ok}"
  meter-fill-met-dark:
    backgroundColor: "{colors.ok-dark}"
  chart-fill-teal:
    backgroundColor: "{colors.chart-teal}"
  chart-fill-teal-dark:
    backgroundColor: "{colors.chart-teal-dark}"
  chart-fill-violet:
    backgroundColor: "{colors.chart-violet}"
  chart-fill-violet-dark:
    backgroundColor: "{colors.chart-violet-dark}"
  chart-fill-amber:
    backgroundColor: "{colors.chart-amber}"
  chart-fill-amber-dark:
    backgroundColor: "{colors.chart-amber-dark}"
  chart-fill-pink:
    backgroundColor: "{colors.chart-pink}"
  chart-fill-pink-dark:
    backgroundColor: "{colors.chart-pink-dark}"
  chart-fill-green:
    backgroundColor: "{colors.chart-green}"
  chart-fill-green-dark:
    backgroundColor: "{colors.chart-green-dark}"
  chart-fill-red:
    backgroundColor: "{colors.chart-red}"
  chart-fill-red-dark:
    backgroundColor: "{colors.chart-red-dark}"
  chart-fill-neutral:
    backgroundColor: "{colors.chart-neutral}"
  chart-fill-neutral-dark:
    backgroundColor: "{colors.chart-neutral-dark}"
  image-thumb:
    rounded: "{rounded.control}"
  image-mini:
    rounded: "{rounded.chip}"
  image-content:
    rounded: "{rounded.card}"
  image-tile:
    rounded: "{rounded.control}"
  image-rest:
    rounded: "{rounded.card}"
  image-loading:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.skeleton}"
  image-loading-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.skeleton-dark}"
  image-error:
    rounded: "{rounded.card}"
    padding: "{spacing.gap}"
    backgroundColor: "{colors.group}"
  image-error-dark:
    rounded: "{rounded.card}"
    padding: "{spacing.gap}"
    backgroundColor: "{colors.group-dark}"
  canvas-group-rest:
    rounded: "{rounded.card}"
  canvas-group-selected:
    rounded: "{rounded.card}"
  canvas-node-rest:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-rest-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-selected:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-selected-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-warning:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-warning-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-step:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-step-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-start:
    height: "{spacing.control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group}"
  canvas-node-start-dark:
    height: "{spacing.control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-decision:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-decision-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-wait:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-wait-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-call:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-call-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-end:
    height: "{spacing.control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group}"
  canvas-node-end-dark:
    height: "{spacing.control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-plain:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-plain-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-strong:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-strong-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-accent:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.accent-soft}"
  canvas-node-accent-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.accent-soft-dark}"
  canvas-node-attention:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.warn-soft}"
  canvas-node-attention-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.warn-soft-dark}"
  canvas-node-muted:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas}"
  canvas-node-muted-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas-dark}"
  canvas-node-off:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-off-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-dimmed:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas}"
  canvas-node-dimmed-dark:
    height: "{spacing.control}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas-dark}"
  canvas-node-text-overline:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  canvas-node-text-overline-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  canvas-node-text-title:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  canvas-node-text-title-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  canvas-node-text-line:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-node-text-line-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  canvas-node-text-rest:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-node-text-rest-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  canvas-node-text-off:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-node-text-off-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  canvas-node-text-dimmed:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-node-text-dimmed-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  canvas-node-glyph-rest:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-rest-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-selected:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-selected-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-warning:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-warning-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-step:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-step-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-start:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-start-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-decision:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-decision-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-wait:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-wait-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-call:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-call-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-end:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-end-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-plain:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-plain-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-strong:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-strong-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-accent:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.accent-soft}"
  canvas-node-glyph-accent-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.accent-soft-dark}"
  canvas-node-glyph-attention:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.warn-soft}"
  canvas-node-glyph-attention-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.warn-soft-dark}"
  canvas-node-glyph-muted:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas}"
  canvas-node-glyph-muted-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas-dark}"
  canvas-node-glyph-off:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group}"
  canvas-node-glyph-off-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.group-dark}"
  canvas-node-glyph-dimmed:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas}"
  canvas-node-glyph-dimmed-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.canvas-dark}"
  canvas-node-ink-plain:
    textColor: "{colors.ink-body}"
  canvas-node-ink-plain-dark:
    textColor: "{colors.ink-body-dark}"
  canvas-node-ink-strong:
    textColor: "{colors.ink-body}"
  canvas-node-ink-strong-dark:
    textColor: "{colors.ink-body-dark}"
  canvas-node-ink-accent:
    textColor: "{colors.accent-ink}"
  canvas-node-ink-accent-dark:
    textColor: "{colors.accent-ink-dark}"
  canvas-node-ink-attention:
    textColor: "{colors.warn}"
  canvas-node-ink-attention-dark:
    textColor: "{colors.warn-dark}"
  canvas-node-ink-muted:
    textColor: "{colors.ink-meta}"
  canvas-node-ink-muted-dark:
    textColor: "{colors.ink-meta-dark}"
  canvas-node-ink-off:
    textColor: "{colors.ink-meta}"
  canvas-node-ink-off-dark:
    textColor: "{colors.ink-meta-dark}"
  canvas-node-ink-dimmed:
    textColor: "{colors.ink-mark}"
  canvas-node-ink-dimmed-dark:
    textColor: "{colors.ink-mark-dark}"
  canvas-node-name-rest:
    backgroundColor: "{colors.canvas}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  canvas-node-name-rest-dark:
    backgroundColor: "{colors.canvas-dark}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  canvas-node-name-off:
    backgroundColor: "{colors.canvas}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-node-name-off-dark:
    backgroundColor: "{colors.canvas-dark}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  canvas-node-name-dimmed:
    backgroundColor: "{colors.canvas}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-node-name-dimmed-dark:
    backgroundColor: "{colors.canvas-dark}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  stage-done:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  stage-done-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  stage-current:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  stage-current-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  stage-later:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  stage-later-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  stage-ended:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  stage-ended-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  stage-mark-done:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ink-meta}"
  stage-mark-done-dark:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ink-meta-dark}"
  stage-mark-current:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
  stage-mark-later:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
  place-row-rest:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
  place-row-hover:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-hover}"
  place-row-hover-dark:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-hover-dark}"
  place-row-active:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-press}"
  place-row-active-dark:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
    backgroundColor: "{colors.wash-press-dark}"
  place-row-selected:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
  place-row-selected-hover:
    height: "{spacing.control}"
    rounded: "{rounded.row}"
  place-row-glyph-rest:
    textColor: "{colors.ink-meta}"
  place-row-glyph-rest-dark:
    textColor: "{colors.ink-meta-dark}"
  place-row-glyph-selected:
    textColor: "{colors.ink-body}"
  place-row-glyph-selected-dark:
    textColor: "{colors.ink-body-dark}"
  place-tab-idle:
    textColor: "{colors.ink-meta}"
    typography: "{typography.caption}"
  place-tab-idle-dark:
    textColor: "{colors.ink-meta-dark}"
    typography: "{typography.caption}"
  place-tab-selected:
    textColor: "{colors.ink-body}"
    typography: "{typography.caption}"
  place-tab-selected-dark:
    textColor: "{colors.ink-body-dark}"
    typography: "{typography.caption}"
  step-count-segment-done:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ink-meta}"
  step-count-segment-done-dark:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ink-meta-dark}"
  step-count-segment-current:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ink-meta}"
  step-count-segment-current-dark:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.ink-meta-dark}"
  step-count-segment-later:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.fill-neutral}"
  step-count-segment-later-dark:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.fill-neutral-dark}"
  paint-glyphs:
    backgroundColor: "{colors.skeleton}"
    rounded: "{rounded.chip}"
  paint-glyphs-dark:
    backgroundColor: "{colors.skeleton-dark}"
    rounded: "{rounded.chip}"
  paint-box:
    backgroundColor: "{colors.skeleton}"
  paint-box-dark:
    backgroundColor: "{colors.skeleton-dark}"
  paint-control:
    backgroundColor: "{colors.skeleton}"
  paint-control-dark:
    backgroundColor: "{colors.skeleton-dark}"
  action-bar-all:
    rounded: "{rounded.control}"
    height: "{spacing.target}"
  badge:
    rounded: "{rounded.badge}"
    backgroundColor: "{colors.fill-badge}"
  badge-dark:
    rounded: "{rounded.badge}"
    backgroundColor: "{colors.fill-badge-dark}"
  badge-ring:
    rounded: "{rounded.full}"
  badge-ring-centre:
    height: "{spacing.badge}"
    width: "{spacing.badge}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ink-meta}"
  badge-ring-centre-dark:
    height: "{spacing.badge}"
    width: "{spacing.badge}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.ink-meta-dark}"
  badge-words:
    textColor: "{colors.ink-meta}"
  badge-words-dark:
    textColor: "{colors.ink-meta-dark}"
  busy-glyphs:
    height: "{spacing.icon}"
    typography: "{typography.code}"
  canvas-ground:
    backgroundColor: "{colors.canvas}"
  canvas-ground-dark:
    backgroundColor: "{colors.canvas-dark}"
  canvas-group-head:
    height: "{spacing.target}"
    backgroundColor: "{colors.group}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  canvas-group-head-dark:
    height: "{spacing.target}"
    backgroundColor: "{colors.group-dark}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  canvas-port:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.surface}"
  canvas-port-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.surface-dark}"
  canvas-port-hit:
    height: "{spacing.target}"
    width: "{spacing.target}"
  canvas-zoom:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface}"
  canvas-zoom-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.surface-dark}"
  card:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
  card-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
  card-part:
    padding: "{spacing.pad}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
  card-part-dark:
    padding: "{spacing.pad}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
  chart:
    padding: "{spacing.pad}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
  chart-dark:
    padding: "{spacing.pad}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
  chart-dot:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
  chart-key-dot:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
  chart-selected:
    backgroundColor: "{colors.wash-selected}"
  chart-selected-dark:
    backgroundColor: "{colors.wash-selected-dark}"
  chart-tick-lane:
    width: "{spacing.figures}"
  checkbox-mark:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    textColor: "{colors.on-accent}"
  checkbox-mark-dark:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    textColor: "{colors.on-accent-dark}"
  chip-label:
    typography: "{typography.caption}"
    textColor: "{colors.ink-body}"
  chip-label-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-body-dark}"
  code-fold:
    height: "{spacing.target}"
    textColor: "{colors.ink-meta}"
  code-fold-dark:
    height: "{spacing.target}"
    textColor: "{colors.ink-meta-dark}"
  code-name:
    typography: "{typography.code}"
  count:
    textColor: "{colors.ink-meta}"
  count-dark:
    textColor: "{colors.ink-meta-dark}"
  count-label:
    typography: "{typography.caption}"
  definition-absent:
    textColor: "{colors.ink-meta}"
  definition-absent-dark:
    textColor: "{colors.ink-meta-dark}"
  definition-box:
    height: "{spacing.control}"
  definition-name:
    textColor: "{colors.ink-meta}"
    height: "{spacing.line-body}"
  definition-name-dark:
    textColor: "{colors.ink-meta-dark}"
    height: "{spacing.line-body}"
  diff-gutter:
    width: "{spacing.figures}"
    textColor: "{colors.ink-meta}"
  diff-gutter-dark:
    width: "{spacing.figures}"
    textColor: "{colors.ink-meta-dark}"
  diff-mark:
    textColor: "{colors.ink-meta}"
  diff-mark-dark:
    textColor: "{colors.ink-meta-dark}"
  dock:
    backgroundColor: "{colors.surface}"
  dock-dark:
    backgroundColor: "{colors.surface-dark}"
  dock-progress:
    height: "{spacing.hairline}"
    backgroundColor: "{colors.toggle-on}"
  dock-progress-dark:
    height: "{spacing.hairline}"
    backgroundColor: "{colors.toggle-on-dark}"
  dock-time:
    width: "{spacing.figures}"
    typography: "{typography.code}"
    textColor: "{colors.ink-meta}"
  dock-time-dark:
    width: "{spacing.figures}"
    typography: "{typography.code}"
    textColor: "{colors.ink-meta-dark}"
  drag-ghost:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  drag-ghost-dark:
    backgroundColor: "{colors.raised-dark}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  drop-line:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.accent}"
  drop-line-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.accent-dark}"
  drop-on:
    backgroundColor: "{colors.wash-selected}"
  drop-on-dark:
    backgroundColor: "{colors.wash-selected-dark}"
  empty-mark:
    height: "{spacing.control}"
    width: "{spacing.control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.fill-neutral}"
  empty-mark-dark:
    height: "{spacing.control}"
    width: "{spacing.control}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.fill-neutral-dark}"
  empty-part:
    padding: "{spacing.pad}"
  empty-sentence:
    textColor: "{colors.ink-meta}"
  empty-sentence-dark:
    textColor: "{colors.ink-meta-dark}"
  field-error-line:
    typography: "{typography.meta}"
    textColor: "{colors.ink-error}"
  field-error-line-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-error-dark}"
  field-glyph:
    textColor: "{colors.ink-meta}"
  field-glyph-dark:
    textColor: "{colors.ink-meta-dark}"
  field-optional:
    textColor: "{colors.ink-meta}"
  field-optional-dark:
    textColor: "{colors.ink-meta-dark}"
  field-optional-line:
    height: "{spacing.control}"
  field-placeholder:
    textColor: "{colors.ink-meta}"
  field-placeholder-dark:
    textColor: "{colors.ink-meta-dark}"
  field-split:
    height: "{spacing.control}"
  field-unit:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  field-unit-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  file-counts:
    typography: "{typography.meta}"
  file-path:
    typography: "{typography.code}"
  foot-docked:
    backgroundColor: "{colors.raised}"
  foot-docked-dark:
    backgroundColor: "{colors.raised-dark}"
  form-field-summary-glyph:
    textColor: "{colors.ok}"
  form-field-summary-glyph-dark:
    textColor: "{colors.ok-dark}"
  form-foot:
    padding: "{spacing.pad}"
  form-foot-stuck:
    backgroundColor: "{colors.raised}"
  form-foot-stuck-dark:
    backgroundColor: "{colors.raised-dark}"
  gate:
    backgroundColor: "{colors.surface}"
    padding: "{spacing.page}"
  gate-dark:
    backgroundColor: "{colors.surface-dark}"
    padding: "{spacing.page}"
  group:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
  group-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
  icon-button-destructive:
    textColor: "{colors.danger}"
  icon-button-destructive-dark:
    textColor: "{colors.danger-dark}"
  icon-button-primary:
    backgroundColor: "{colors.act-accent}"
    textColor: "{colors.on-act-accent}"
  icon-button-primary-dark:
    backgroundColor: "{colors.act-accent-dark}"
    textColor: "{colors.on-act-accent-dark}"
  image-close:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.raised}"
  image-close-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.raised-dark}"
  image-failed-ink:
    textColor: "{colors.ink-meta}"
  image-failed-ink-dark:
    textColor: "{colors.ink-meta-dark}"
  image-full:
    padding: "{spacing.page}"
  image-remove:
    height: "{spacing.target}"
    width: "{spacing.target}"
    rounded: "{rounded.full}"
  image-remove-disc:
    padding: "{spacing.gap}"
    backgroundColor: "{colors.raised}"
  image-remove-disc-dark:
    padding: "{spacing.gap}"
    backgroundColor: "{colors.raised-dark}"
  item-fact-hit:
    height: "{spacing.target}"
    width: "{spacing.target}"
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  item-fact-hit-dark:
    height: "{spacing.target}"
    width: "{spacing.target}"
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  item-overline:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  item-overline-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  item-pill:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-body}"
  item-pill-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.ink-body-dark}"
  item-pill-glyph:
    textColor: "{colors.ink-meta}"
  item-pill-glyph-dark:
    textColor: "{colors.ink-meta-dark}"
  item-pill-hit:
    height: "{spacing.target}"
    width: "{spacing.target}"
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  item-pill-hit-dark:
    height: "{spacing.target}"
    width: "{spacing.target}"
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  link-target:
    height: "{spacing.target}"
  list-band:
    backgroundColor: "{colors.band}"
  list-band-dark:
    backgroundColor: "{colors.band-dark}"
  lock-glyph:
    textColor: "{colors.ink-meta}"
  lock-glyph-dark:
    textColor: "{colors.ink-meta-dark}"
  message-attach-region:
    width: "{spacing.control}"
  message-bubble:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.fill-neutral}"
  message-bubble-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.fill-neutral-dark}"
  message-code:
    textColor: "{colors.ink-meta}"
  message-code-dark:
    textColor: "{colors.ink-meta-dark}"
  message-input-box:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
    padding: "{spacing.gap}"
  message-input-box-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
    padding: "{spacing.gap}"
  message-open:
    rounded: "{rounded.control}"
    height: "{spacing.target}"
    textColor: "{colors.ink-meta}"
  message-open-dark:
    rounded: "{rounded.control}"
    height: "{spacing.target}"
    textColor: "{colors.ink-meta-dark}"
  meter-mark:
    backgroundColor: "{colors.ink-body}"
  meter-mark-dark:
    backgroundColor: "{colors.ink-body-dark}"
  meter-track:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.fill-neutral}"
  meter-track-dark:
    height: "{spacing.gap}"
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.fill-neutral-dark}"
  option-list:
    padding: "{spacing.gap}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
  option-list-dark:
    padding: "{spacing.gap}"
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
  option-radio-dot:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.toggle-on}"
  option-radio-dot-dark:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.toggle-on-dark}"
  option-row:
    height: "{spacing.row}"
  otp-digit:
    typography: "{typography.heading}"
    textColor: "{colors.ink-body}"
  otp-digit-dark:
    typography: "{typography.heading}"
    textColor: "{colors.ink-body-dark}"
  page-body:
    padding: "{spacing.page}"
  page-head:
    backgroundColor: "{colors.surface}"
  page-head-dark:
    backgroundColor: "{colors.surface-dark}"
  page-within:
    textColor: "{colors.ink-meta}"
  page-within-dark:
    textColor: "{colors.ink-meta-dark}"
  page-within-sep:
    textColor: "{colors.ink-mark}"
  page-within-sep-dark:
    textColor: "{colors.ink-mark-dark}"
  pending-fill:
    backgroundColor: "{colors.ink-meta}"
  pending-fill-dark:
    backgroundColor: "{colors.ink-meta-dark}"
  pending-left:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  pending-left-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  pending-track:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.group}"
    height: "{spacing.control}"
  pending-track-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.group-dark}"
    height: "{spacing.control}"
  picker-empty:
    textColor: "{colors.ink-meta}"
  picker-empty-dark:
    textColor: "{colors.ink-meta-dark}"
  picker-value:
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  picker-value-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  popover:
    padding: "{spacing.gap}"
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.popover}"
  popover-dark:
    padding: "{spacing.gap}"
    backgroundColor: "{colors.raised-dark}"
    rounded: "{rounded.popover}"
  prose:
    typography: "{typography.body}"
  prose-codespan:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.fill-neutral}"
    typography: "{typography.code}"
  prose-codespan-dark:
    rounded: "{rounded.chip}"
    backgroundColor: "{colors.fill-neutral-dark}"
    typography: "{typography.code}"
  prose-diff-body:
    padding: "{spacing.pad}"
  qr-code:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.qr-tile}"
  qr-code-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.qr-tile-dark}"
  qr-code-ink:
    textColor: "{colors.qr-ink}"
  qr-code-ink-dark:
    textColor: "{colors.qr-ink-dark}"
  remove-hit:
    rounded: "{rounded.full}"
  row-flag:
    textColor: "{colors.ink-meta}"
  row-flag-dark:
    textColor: "{colors.ink-meta-dark}"
  row-retry:
    height: "{spacing.control}"
    width: "{spacing.control}"
  row-ring:
    height: "{spacing.dot}"
    width: "{spacing.dot}"
    rounded: "{rounded.full}"
  row-ring-filled:
    backgroundColor: "{colors.ink-meta}"
  row-ring-filled-dark:
    backgroundColor: "{colors.ink-meta-dark}"
  row-trailing:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  row-trailing-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  row-warning:
    textColor: "{colors.warn}"
  row-warning-dark:
    textColor: "{colors.warn-dark}"
  scramble:
    rounded: "{rounded.chip}"
  scrim:
    backgroundColor: "{colors.scrim}"
  scrim-dark:
    backgroundColor: "{colors.scrim-dark}"
  section-label:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  section-label-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  section-toggle:
    height: "{spacing.target}"
    rounded: "{rounded.row}"
  segmented-control:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.group}"
  segmented-control-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.group-dark}"
  segment-ground:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.wash-selected}"
    height: "{spacing.control}"
  segment-ground-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.wash-selected-dark}"
    height: "{spacing.control}"
  sheet:
    backgroundColor: "{colors.raised}"
  sheet-dark:
    backgroundColor: "{colors.raised-dark}"
  sheet-centered:
    padding: "{spacing.pad}"
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.sheet}"
  sheet-centered-dark:
    padding: "{spacing.pad}"
    backgroundColor: "{colors.raised-dark}"
    rounded: "{rounded.sheet}"
  sheet-desktop:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.sheet}"
  sheet-desktop-dark:
    backgroundColor: "{colors.raised-dark}"
    rounded: "{rounded.sheet}"
  sheet-foot:
    backgroundColor: "{colors.raised}"
  sheet-foot-dark:
    backgroundColor: "{colors.raised-dark}"
  sheet-parts:
    padding: "{spacing.pad}"
  shell-banner:
    padding: "{spacing.page}"
  shell-column:
    backgroundColor: "{colors.canvas}"
  shell-column-dark:
    backgroundColor: "{colors.canvas-dark}"
  shell-group-label:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta}"
  shell-group-label-dark:
    typography: "{typography.caption}"
    textColor: "{colors.ink-meta-dark}"
  shell-layer:
    backgroundColor: "{colors.surface}"
  shell-layer-dark:
    backgroundColor: "{colors.surface-dark}"
  shell-lockup:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
  shell-rail:
    backgroundColor: "{colors.surface}"
  shell-rail-dark:
    backgroundColor: "{colors.surface-dark}"
  shell-rail-entry:
    height: "{spacing.control}"
  shell-rail-glyph:
    height: "{spacing.control}"
    width: "{spacing.control}"
  shell-sidebar:
    backgroundColor: "{colors.surface}"
  shell-sidebar-dark:
    backgroundColor: "{colors.surface-dark}"
  shell-tab-bar:
    backgroundColor: "{colors.surface}"
  shell-tab-bar-dark:
    backgroundColor: "{colors.surface-dark}"
  slider-fill:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.toggle-on}"
  slider-fill-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.toggle-on-dark}"
  slider-label:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta}"
  slider-label-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-meta-dark}"
  slider-rest:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.edge-strong}"
  slider-rest-dark:
    rounded: "{rounded.full}"
    backgroundColor: "{colors.edge-strong-dark}"
  slider-thumb:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.surface}"
  slider-thumb-dark:
    height: "{spacing.icon-meta}"
    width: "{spacing.icon-meta}"
    rounded: "{rounded.full}"
    backgroundColor: "{colors.surface-dark}"
  slider-track:
    height: "{spacing.line-body}"
  slider-value:
    typography: "{typography.body}"
    textColor: "{colors.ink-body}"
  slider-value-dark:
    typography: "{typography.body}"
    textColor: "{colors.ink-body-dark}"
  spinner:
    height: "{spacing.icon}"
    width: "{spacing.icon}"
  spinner-arc:
    rounded: "{rounded.full}"
  spinner-track:
    rounded: "{rounded.full}"
  stage-check:
    textColor: "{colors.canvas}"
  stage-check-dark:
    textColor: "{colors.canvas-dark}"
  stage-cross:
    textColor: "{colors.danger}"
  stage-cross-dark:
    textColor: "{colors.danger-dark}"
  state-chip-label:
    typography: "{typography.caption}"
  stats:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface}"
  stats-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.surface-dark}"
  stats-cell:
    padding: "{spacing.pad}"
  stats-edge:
    rounded: "{rounded.card}"
  stats-opens:
    textColor: "{colors.ink-mark}"
  stats-opens-dark:
    textColor: "{colors.ink-mark-dark}"
  status-label:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta}"
  status-label-dark:
    typography: "{typography.meta}"
    textColor: "{colors.ink-meta-dark}"
  status-spinner:
    textColor: "{colors.accent-ink}"
  status-spinner-dark:
    textColor: "{colors.accent-ink-dark}"
  switcher:
    height: "{spacing.target}"
    rounded: "{rounded.control}"
  table:
    typography: "{typography.body}"
  table-change:
    textColor: "{colors.ink-meta}"
  table-change-dark:
    textColor: "{colors.ink-meta-dark}"
  table-frozen:
    backgroundColor: "{colors.surface}"
  table-frozen-dark:
    backgroundColor: "{colors.surface-dark}"
  thread-latest:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.raised}"
  thread-latest-dark:
    rounded: "{rounded.control}"
    backgroundColor: "{colors.raised-dark}"
  toast:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.raised}"
  toast-dark:
    rounded: "{rounded.card}"
    backgroundColor: "{colors.raised-dark}"
  toasts:
    padding: "{spacing.page}"
  toolbar-filters-popover:
    padding: "{spacing.gap}"
  tooltip:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  tooltip-dark:
    backgroundColor: "{colors.raised-dark}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  tooltip-cut:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body}"
  tooltip-cut-dark:
    backgroundColor: "{colors.raised-dark}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    textColor: "{colors.ink-body-dark}"
  tree-rail:
    width: "{spacing.stack}"
  waveform-bar:
    height: "{spacing.control}"
    rounded: "{rounded.control}"
  waveform-record:
    rounded: "{rounded.control}"
  word-act:
    rounded: "{rounded.control}"
    height: "{spacing.target}"
---

# slotform

Emitted from `@slotform/ui-core` by `pnpm --filter @slotform/ui-core design-md`. Never edit it by hand: change the contract and emit again.

## Overview

One closed token contract, the approved foundations sheet, drawn by two UI plugins: `react-ui` on the web and `native-ui` on React Native. A product sets six knobs, never a token; a component renders its matrix class sets and takes no class or style. Every color has a light and a dark value: the front matter names the light one bare and the dark one with a `-dark` suffix, and each component entry that names a color has a `-dark` twin. `primary` is `accent`, the primary act's fill.

| Knob | Value |
| --- | --- |
| hue.accent | 264 |
| hue.cast | 264, the accent's hue unless set |
| radius | 6 px on a control, 8 px on a layer |
| fonts | sans `IBM Plex Sans`, mono `IBM Plex Mono` |
| size | 13 px desktop body; every type size, space and size is a formula over the body |
| defaultMode | the system preference |

## Colors

Colors are OKLCH, named by the place they draw. Neutrals cast on one hue at a fixed chroma per role (the cast knob moves the hue, never the chroma, so no contrast moves), one accent hue (its chroma is held inside sRGB at any hue), three status hues, six hued chip families and a neutral one (`fill-neutral` under `ink-body`, no mark), 7 chart fills (the chip hues and a grey), 8 avatar steps. A wash is the body ink at an alpha, so it sits on any surface as one more step.

| Role | Light | Dark | Draws |
| --- | --- | --- | --- |
| `canvas` | `oklch(0.974 0.002 264)` | `oklch(0.16 0.005 264)` | the page |
| `surface` | `oklch(1 0 0)` | `oklch(0.207 0.006 264)` | a card, a field, a row |
| `group` | `oklch(0.947 0.004 264)` | `oklch(0.25 0.007 264)` | a filled tile, a chip ground |
| `band` | `oklch(1 0 0)` | `oklch(0.207 0.006 264)` | a list's group band and a section band |
| `raised` | `oklch(1 0 0)` | `oklch(0.25 0.007 264)` | a popover, a dialog, a sheet, a toast |
| `edge` | `oklch(0.915 0.004 264)` | `oklch(0.298 0.008 264)` | the hairline over canvas and surface; on a raised ground (`group`, `raised`) the container re-points it to `edge-raised`, on a soft ground (`accent-soft`, `ok-soft`, `warn-soft`, `danger-soft`, `chip-neutral-soft`) to `edge-strong`, so a part never picks between them |
| `edge-raised` | `oklch(0.915 0.004 264)` | `oklch(0.332 0.008 264)` | the hairline inside a group and on a lifted layer |
| `edge-strong` | `oklch(0.59 0.012 264)` | `oklch(0.585 0.01 264)` | a control's boundary, at 3:1, held on every soft ground |
| `grid` | `oklch(0.843 0.004 264)` | `oklch(0.315 0.008 264)` | the canvas's dot grid, at 1.5:1 on `canvas` |
| `scrim` | `oklch(0.2 0.01 264 / 0.45)` | `oklch(0 0 0 / 0.5)` | the veil behind a dialog or a sheet |
| `ink-body` | `oklch(0.2 0.008 264)` | `oklch(0.97 0.002 264)` | the primary line of anything |
| `ink-meta` | `oklch(0.45 0.012 264)` | `oklch(0.76 0.01 264)` | a secondary line, a count, an absent or optional word, a placeholder, a table header: text at 4.5:1 on `canvas`, `surface`, `group` and a selected row |
| `ink-mark` | `oklch(0.61 0.01 264)` | `oklch(0.575 0.01 264)` | a mark that is no word (a separator, a chevron): 3:1 on `canvas`, `surface`, `group` and a selected row |
| `accent` | `oklch(0.52 0.19 264)` | `oklch(0.54 0.19 264)` | the filled act |
| `on-accent` | `oklch(1 0 0)` | `oklch(1 0 0)` | text on `accent` |
| `accent-soft` | `oklch(0.95 0.023 264)` | `oklch(0.29 0.06 264)` | a tinted tile |
| `accent-ink` | `oklch(0.505 0.19 264)` | `oklch(0.72 0.13 264)` | a link, the focus ring, a selection outline |
| `accent-edge` | `oklch(0.728 0.107 264)` | `oklch(0.505 0.095 264)` | an `active` or `running` state pill's outline |
| `ok` | `oklch(0.49 0.129 150)` | `oklch(0.66 0.17 150)` | the `done` mark, an added line's ink |
| `ok-soft` | `oklch(0.965 0.04 150)` | `oklch(0.28 0.05 150)` | the ground under an `ok` mark, an added line |
| `ok-edge` | `oklch(0.728 0.085 150)` | `oklch(0.47 0.11 150)` | a `done` state pill's outline |
| `warn` | `oklch(0.48 0.099 70)` | `oklch(0.75 0.15 80)` | a caution's ink: a banner's glyph and act, a change mark |
| `warn-soft` | `oklch(0.965 0.036 85)` | `oklch(0.25 0.035 75)` | the ground under a `warn` mark |
| `warn-edge` | `oklch(0.722 0.067 73.984)` | `oklch(0.5 0.092 79.055)` | an `attention` state pill's outline |
| `danger` | `oklch(0.515 0.19 25)` | `oklch(0.71 0.178 25)` | the `failed` mark, a destructive act's label, an error ring, the filled destructive act |
| `danger-soft` | `oklch(0.965 0.016 20)` | `oklch(0.25 0.04 25)` | the ground under a `danger` mark, a removed line |
| `danger-edge` | `oklch(0.74 0.103 24.612)` | `oklch(0.48 0.109 25)` | a `failed` state pill's outline |
| `neutral-soft` | `oklch(0.92 0.012 264)` | `oklch(0.33 0.012 264)` | the ground of a `waiting` or `idle` state pill, opaque, apart from a disabled act's fill and from an outlined pill's sheet |
| `chip-red` | `oklch(0.56 0.2 25)` | `oklch(0.75 0.147 25)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-red-soft` | `oklch(0.945 0.026 25)` | `oklch(0.3 0.05 25)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-red-ink` | `oklch(0.42 0.1 25)` | `oklch(0.87 0.068 25)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-amber` | `oklch(0.62 0.127 85)` | `oklch(0.75 0.15 85)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-amber-soft` | `oklch(0.945 0.035 85)` | `oklch(0.3 0.05 85)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-amber-ink` | `oklch(0.42 0.085 85)` | `oklch(0.87 0.08 85)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-green` | `oklch(0.5 0.154 145)` | `oklch(0.6 0.185 145)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-green-soft` | `oklch(0.945 0.035 145)` | `oklch(0.3 0.05 145)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-green-ink` | `oklch(0.42 0.1 145)` | `oklch(0.87 0.08 145)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-teal` | `oklch(0.61 0.102 195)` | `oklch(0.71 0.118 195)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-teal-soft` | `oklch(0.945 0.035 195)` | `oklch(0.3 0.05 195)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-teal-ink` | `oklch(0.42 0.07 195)` | `oklch(0.87 0.08 195)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-violet` | `oklch(0.51 0.2 305)` | `oklch(0.65 0.2 305)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-violet-soft` | `oklch(0.945 0.032 305)` | `oklch(0.3 0.05 305)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-violet-ink` | `oklch(0.42 0.1 305)` | `oklch(0.87 0.078 305)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-pink` | `oklch(0.51 0.2 350)` | `oklch(0.6 0.2 350)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-pink-soft` | `oklch(0.945 0.031 350)` | `oklch(0.3 0.05 350)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-pink-ink` | `oklch(0.42 0.1 350)` | `oklch(0.87 0.08 350)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-neutral-soft` | `oklch(0.2 0.008 264 / 0.08)` | `oklch(0.97 0.002 264 / 0.08)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chip-neutral-ink` | `oklch(0.2 0.008 264)` | `oklch(0.97 0.002 264)` | a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft |
| `chart-red` | `oklch(0.63 0.12 25)` | `oklch(0.55 0.088 25)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `chart-amber` | `oklch(0.62 0.078 85)` | `oklch(0.54 0.09 85)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `chart-green` | `oklch(0.61 0.092 145)` | `oklch(0.53 0.111 145)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `chart-teal` | `oklch(0.61 0.061 195)` | `oklch(0.53 0.071 195)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `chart-violet` | `oklch(0.63 0.12 305)` | `oklch(0.55 0.12 305)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `chart-pink` | `oklch(0.63 0.12 350)` | `oklch(0.555 0.12 350)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `chart-neutral` | `oklch(0.62 0.012 264)` | `oklch(0.57 0.01 264)` | a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group` |
| `avatar-1` | `oklch(0.88 0.062 20)` | `oklch(0.4 0.08 20)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-1-ink` | `oklch(0.38 0.1 20)` | `oklch(0.92 0.04 20)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-2` | `oklch(0.88 0.07 60)` | `oklch(0.4 0.08 60)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-2-ink` | `oklch(0.38 0.088 60)` | `oklch(0.92 0.05 60)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-3` | `oklch(0.88 0.07 100)` | `oklch(0.4 0.08 100)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-3-ink` | `oklch(0.38 0.078 100)` | `oklch(0.92 0.05 100)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-4` | `oklch(0.88 0.07 150)` | `oklch(0.4 0.08 150)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-4-ink` | `oklch(0.38 0.1 150)` | `oklch(0.92 0.05 150)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-5` | `oklch(0.88 0.07 190)` | `oklch(0.4 0.068 190)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-5-ink` | `oklch(0.38 0.064 190)` | `oklch(0.92 0.05 190)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-6` | `oklch(0.88 0.07 230)` | `oklch(0.4 0.078 230)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-6-ink` | `oklch(0.38 0.074 230)` | `oklch(0.92 0.047 230)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-7` | `oklch(0.88 0.057 270)` | `oklch(0.4 0.08 270)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-7-ink` | `oklch(0.38 0.1 270)` | `oklch(0.92 0.037 270)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-8` | `oklch(0.88 0.07 320)` | `oklch(0.4 0.08 320)` | an `Avatar`'s fill and the initial on it, one step per name |
| `avatar-8-ink` | `oklch(0.38 0.1 320)` | `oklch(0.92 0.05 320)` | an `Avatar`'s fill and the initial on it, one step per name |
| `wash-hover` | `oklch(0.2 0.008 264 / 0.05)` | `oklch(0.97 0.002 264 / 0.05)` | a transparent part under the pointer |
| `wash-press` | `oklch(0.2 0.008 264 / 0.08)` | `oklch(0.97 0.002 264 / 0.08)` | a transparent part pressed |
| `wash-selected` | `oklch(0.2 0.008 264 / 0.11)` | `oklch(0.97 0.002 264 / 0.11)` | a selected row or chip |
| `wash-selected-hover` | `oklch(0.2 0.008 264 / 0.15)` | `oklch(0.97 0.002 264 / 0.15)` | a selected row under the pointer |
| `skeleton` | `oklch(0.2 0.008 264 / 0.09)` | `oklch(0.97 0.002 264 / 0.09)` | a loading bar |
| `fill-disabled` | `oklch(0.2 0.008 264 / 0.06)` | `oklch(0.97 0.002 264 / 0.06)` | a disabled act's or chip's box |
| `fill-neutral` | `oklch(0.2 0.008 264 / 0.08)` | `oklch(0.97 0.002 264 / 0.08)` | a resting neutral ground: a grey chip, a message bubble |
| `fill-badge` | `oklch(0.45 0.012 264 / 0.1)` | `oklch(0.76 0.01 264 / 0.1)` | a badge's soft ground: the meta ink at a tenth, the words in the meta ink at 4.5:1 on it |
| `ring` | `oklch(0.505 0.19 264)` | `oklch(0.72 0.13 264)` | the focus ring |
| `selected-outline` | `oklch(0.505 0.19 264)` | `oklch(0.72 0.13 264)` | a selected tile's outline |
| `edge-hover` | `oklch(0.59 0.012 264)` | `oklch(0.585 0.01 264)` | a field's boundary under the pointer |
| `edge-error` | `oklch(0.515 0.19 25)` | `oklch(0.71 0.178 25)` | a field's boundary in error |
| `ink-error` | `oklch(0.515 0.19 25)` | `oklch(0.71 0.178 25)` | an error message |
| `ink-disabled` | `oklch(0.665 0.01 264)` | `oklch(0.506 0.01 264)` | a disabled part's label, about 3:1, which WCAG exempts |
| `act-accent` | `oklch(0.52 0.19 264)` | `oklch(0.54 0.19 264)` | the primary act's fill; `-hover`, `-press` and `-pending` its states |
| `on-act-accent` | `oklch(1 0 0)` | `oklch(1 0 0)` | the primary act's label |
| `act-accent-hover` | `oklch(0.458 0.167 264)` | `oklch(0.475 0.167 264)` | the primary act's fill; `-hover`, `-press` and `-pending` its states |
| `act-accent-press` | `oklch(0.406 0.148 264)` | `oklch(0.421 0.148 264)` | the primary act's fill; `-hover`, `-press` and `-pending` its states |
| `act-accent-pending` | `oklch(0.664 0.133 264)` | `oklch(0.426 0.134 264)` | the primary act's fill; `-hover`, `-press` and `-pending` its states |
| `act-danger` | `oklch(0.515 0.19 25)` | `oklch(0.5 0.17 25)` | a confirm's destructive act's fill; `-hover`, `-press` and `-pending` its states |
| `on-act-danger` | `oklch(1 0 0)` | `oklch(1 0 0)` | the filled destructive act's label |
| `act-danger-hover` | `oklch(0.453 0.167 25)` | `oklch(0.44 0.15 25)` | a confirm's destructive act's fill; `-hover`, `-press` and `-pending` its states |
| `act-danger-press` | `oklch(0.402 0.148 25)` | `oklch(0.39 0.133 25)` | a confirm's destructive act's fill; `-hover`, `-press` and `-pending` its states |
| `act-danger-pending` | `oklch(0.661 0.133 25)` | `oklch(0.398 0.118 24.377)` | a confirm's destructive act's fill; `-hover`, `-press` and `-pending` its states |
| `switch-off` | `oklch(0.59 0.012 264)` | `oklch(0.585 0.01 264)` | a switch's track off; `-hover` under the pointer |
| `switch-off-hover` | `oklch(0.532 0.011 264)` | `oklch(0.643 0.009 264)` | a switch's track off; `-hover` under the pointer |
| `toggle-on` | `oklch(0.52 0.19 264)` | `oklch(0.54 0.19 264)` | a toggle on: a switch's track, a checked box, a slider's fill; `-hover` under the pointer |
| `toggle-on-hover` | `oklch(0.458 0.167 264)` | `oklch(0.595 0.167 264)` | a toggle on: a switch's track, a checked box, a slider's fill; `-hover` under the pointer |
| `switch-thumb` | `oklch(1 0 0)` | `oklch(1 0 0)` | a switch's knob |
| `qr-tile` | `oklch(1 0 0)` | `oklch(1 0 0)` | a QR code's tile, light in both modes |
| `qr-ink` | `oklch(0.2 0.008 264)` | `oklch(0.2 0.008 264)` | a QR code's modules, dark in both modes |

Status colors: `active` is `accent-ink`, `running` is `accent-ink` drawn as a spinner in the dot's place, `waiting` and `idle` are `ink-meta`, `done` is `ok`, `attention` is `chip-amber`, `failed` is `danger`.

A chart's series take the chart fills in order: `chart-teal`, `chart-violet`, `chart-amber`, `chart-pink`, `chart-green`, `chart-red`, `chart-neutral`; one series takes the first, and the last is the grey. A meter at or above 0.9 of its max is near, and above its max is over.

## Typography

8 roles, named by place. Two rules decide the role: size follows structure, never emphasis (the primary line of anything is `body`, a secondary line is `meta`, emphasis inside a line is weight 500, never a size change); and a size role names a place once (the Place column below). There is no label role: a field label and a row's leading cell are `body` at 500, a table header is `meta` at 500. The scale moves with density (desktop body 13, touch body 16, room body 16 canvas units); nothing else moves it, except that in the room `display` stands 5 times the body (a glanceable figure, not a stat inside a page).

| Role | Desktop | Touch | Room | Weight | Ink | Place |
| --- | --- | --- | --- | --- | --- | --- |
| `display` | 36px / 40px | 44px / 48px | 80 / 88 | 500 | `ink-body` | a display number, one per screen, in tabular figures |
| `figure` | 24px / 28px | 30px / 36px | 30 / 36 | 500 | `ink-body` | a count's number in a strip of them, in tabular figures |
| `title` | 20px / 26px | 24px / 32px | 24 / 32 | 500 | `ink-body` | a page's or a record's name, once per page or record |
| `heading` | 13px / 20px | 16px / 24px | 16 / 24 | 500 | `ink-body` | a section's or a card's name, never inside a row |
| `body` | 13px / 20px | 16px / 24px | 16 / 24 | 400 | `ink-body` | the primary line of anything: prose, a row, a field, a menu item |
| `meta` | 12px / 18px | 15px / 22px | 15 / 22 | 400 | `ink-meta` | a secondary line, a description, a table header at 500 |
| `caption` | 12px / 18px | 15px / 22px | 15 / 22 | 400 | `ink-meta` | text inside a small component (a chip, a key hint), never a sentence |
| `code` | 12px / 18px | 15px / 22px | 15 / 22 | 400 | `ink-body` | what a machine reads |

Tracking: `display` -0.02em, `title` -0.01em, `caption` 0.01em, and `label` 0.07em for a section's uppercase label; the rest 0. `sans` is `"IBM Plex Sans", "IBM Plex Sans Fallback", ui-sans-serif, system-ui, sans-serif`; `mono` is `"IBM Plex Mono", "IBM Plex Mono Fallback", ui-monospace, "SFMono-Regular", Menlo, monospace`. Each named family is followed by its metric fallback face. Running text wraps at `measure`, 58 characters at the sans face's figure advance of the body size, rounded up: 453px on the desktop, 557px on touch, one width for every role of text (so a consumer face with a wider "0" overflows it).

## Layout

Spacing roles are multiples of a 4 px base at the default `size`, picked per density, named by what they separate:

| Role | Desktop | Touch | Room | Separates |
| --- | --- | --- | --- | --- |
| `gap` | 6px | 8px | 8 | between the siblings of a row (glyph and label, label and value, act and act) and above and below a row's line |
| `badge` | 4px | 4px | 4 | between the badges of a facts line, across and down |
| `pad` | 12px | 16px | 16 | a box's inset: a control's inline padding, a sheet, a card, a popover |
| `stack` | 16px | 16px | 16 | between the parts of one block: the fields of a form, a title block and its list |
| `section` | 24px | 24px | 24 | between the blocks of a page |
| `page` | 24px | 16px | 48 | the page inset |

Sizes are heights and squares in the same namespace, every one a formula over the body size but the target, which is declared per density; a component's own measure is a multiple of one of them in its recipe (a text area's three body lines), never a size of its own. Density is a theme and never a knob: the web draws the desktop set where the primary pointer is fine and the viewport is at least `tablet` wide (768px) and the touch set everywhere else, native draws the touch set, and a `data-density` attribute on the web root pins either (the supported answer for a desktop window narrower than `tablet`, a browser extension popup: `data-density="desktop"` on the root, on a page that does not use the Shell). A molecule whose structure follows density (an action bar at natural width on the desktop, full width on touch) reads it through the web's `touch:` variant, the same rule (a `data-density="touch"` pin, or no `desktop` pin where the pointer is not fine or the viewport is narrower than `tablet`); native is the touch set, so its molecules draw the touch structure with no variant. The room is the one set a screen declares (`Panes`'s `distance`), since no query detects how far a screen is read from: the touch set drawn on a 960 × 540 canvas, so the Room columns are canvas units, each multiplied by the room unit `u = max(1px, min(100vw / 960, 100dvh / 540))` (native computes it from the window's size), 2 px at 1920 × 1080. The room's `page` is 48 all round (the ten-foot safe area), its radii, fixed widths, hairline and ring scale by `u` too, and its structure is the touch one (`touch:` matches inside it). A room page holds one column and never splits, because breakpoints stay px while its widths scale, and it holds no menu, picker or sheet, whose layers open outside it. It keeps the app's mode, and a screen read from across a room runs dark. Two limits: `vw` sizes ignore browser zoom, and a scaled size is fractional, outside the even-pixel rule. Every touch target is at least 44px; on the desktop every interactive part keeps a 28px hit area whatever it draws.

| Size | Desktop | Touch | Room | Is |
| --- | --- | --- | --- | --- |
| `control` | 32px | 44px | 44 | a button, a field, a segmented control: one body line and a gap above and below it, never under the target |
| `target` | 28px | 44px | 44 | the least hit area of any interactive part, the one size declared per density |
| `row` | 32px | 44px | 44 | a one-line list row or table row, the floor of its height (`min-h-row`): the control's measure |
| `line-body` | 20px | 24px | 24 | one body line's box: the unit a text box's floor or cap counts in (a text area's three, a message input's eight, an image's twenty) |
| `hairline` | 1px | 1px | 1 | a border's width, and the unit a thin mark counts in (a track's two, the current bar's three) |
| `icon-meta` | 14px | 16px | 16 | an icon beside meta or caption text, a switch's knob, a slider's thumb |
| `icon` | 16px | 18px | 18 | an icon beside body text, a spinner |
| `icon-control` | 18px | 20px | 20 | an icon inside a control, a checkbox's box, a switch's height |
| `dot` | 7px | 8px | 8 | a status or chip mark |
| `figures` | 29px | 36px | 36 | four tabular figures at the code size: a diff's number columns, a file row's count lanes |
| `measure` | 453px | 557px | 557 | the width of running text: 58 characters at the sans face's figure advance of the body size, one width for every role of text |

An icon's stroke is a weight on Lucide's 24-unit grid, so it scales with the icon: `line` 2, an icon's own, and `mark` 3.5, a mark that carries meaning at the meta size (a checkbox's tick and dash, a change mark's glyph), which at 14px draws 2.0416666666666665 px where `line` draws 1 px across two pixel rows at half coverage. No component spells a stroke number.

Widths of lifted layers, never stretched to their container, and of a frame's fixed regions, each a count of the space base (the sidebar is 55 of them) so no font moves it: `popover` 240px, `toast` 360px, `dialog` 520px, `sheet` 640px, `sidebar` 220px, `list` 520px, `region-min` 340px, `reading` 720px, `column` 300px, `auth` 400px, `empty` 320px, `node` 240px. The short label's measure is characters: `measure-short` 20ch (native 192px, at the body size, so the size of the text it is read in is lost there). Breakpoints: `tablet` 768px, `desktop` 1024px; they are the only responsive variants, of the viewport (`tablet:`) and, on the web, of a Pane's width (`page-tablet:`, `page-max-tablet:`) and of a Place's (`place-max-tablet:`), by which a Place stands its last Pane alone, one of a list row's (`row-two-line:`, below `rowOneLine`, 765 px), by which a row stands its meta under its title, and one of a rules list's (`rules-stacked:`, below `rulesOneRow`, 394 px), by which a rule stacks its terms, and one of a Pane's (`definitions-stacked:`, below `definitionsOneRow`, 376 px), by which a definition row stands its value under its label as touch does, and one of an action bar's (`acts-stacked:`, up to `actsStackedMax`, 400 px), by which its acts stack one per row across the block it closes, and two of a Pane bar's: `trail-whole:` (from `trailWhole`, 928 px), by which a trail stands whole and below which the places between its top and current place fold into one menu, and `context-whole:` (from `contextWhole`, 770 px), by which the context pick stands in the bar and below which it is a row of the More menu.

## Elevation & Depth

A card at rest has a hairline and no shadow. Two elevations lift a layer, each per mode: `shadow-float` (light `0 1px 2px rgba(20, 22, 27, 0.06), 0 4px 12px rgba(20, 22, 27, 0.08)`, dark `0 1px 2px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.5)`); `shadow-modal` (light `0 2px 4px rgba(20, 22, 27, 0.06), 0 16px 40px rgba(20, 22, 27, 0.14)`, dark `0 2px 4px rgba(0, 0, 0, 0.4), 0 16px 40px rgba(0, 0, 0, 0.65)`). `shadow-float` lifts a popover, a menu, a picker's list, a toast and an act floating over what scrolls (a touch Place's act, a Thread's Latest); `shadow-modal` a dialog, a sheet and a command palette. In dark the lift is carried by the `raised` step and the hairline as much as by the shadow. The hairline is 1 px; the focus ring is `ring` at 2 px, 2 px outside the box, drawn inward inside a list (in the room 1 and 2 canvas units, 2 and 4 px at 1920 × 1080). The layers over the page stand in one order, each `--layer-<layer>` read as `z-(--layer-<layer>)` on the web: `sidebar` 1 < `sheet` 2 < `popover` 3 < `toasts` 4, the page at 0, a part lifted inside the page staying in it. The Shell's sidebar (its rail and column, one body) stands on `sidebar`, over the page as it slides and under a sheet's scrim; a sheet's scrim and the sheet stand on `sheet`, a popover over a sheet it opens from, and the toasts over both, so a toast raised while a sheet or a confirm is open is seen and its dismiss pressed.

## Shapes

| Radius | Value | Rounds |
| --- | --- | --- |
| `chip` | 6px | an outlined chip, a skeleton bar, a checkbox |
| `badge` | 5px | a badge, a fact's soft box in a line of text |
| `control` | 6px | a button, a field, a segmented control |
| `row` | 6px | a menu item, a highlighted row |
| `card` | 8px | a card, a toast |
| `popover` | 8px | a popover, a menu |
| `sheet` | 8px | a sheet's leading corners, a centred sheet |
| `full` | 9999px | a dot, an avatar, a switch, a spinner, a slider's track and thumb, a ring mark, a remove act's hit |

## Components

The front matter's components are the matrix class sets: one entry per axis value of each matrix group, a group's label layer folded into it, and one per single class set. Borders, weights, gaps and side paddings stay in the class strings. Every component the roster ships, the matrix groups, their class sets and single class sets it draws and the states it has:

A docked sheet's body keeps 3 rows (`row`) at least and scrolls past 40% of its foot's region. A docked foot leaves the log above it 2 rows: where the region is short the body gives to that floor first, then to its own floor and below it, then the log goes, and the sheet's head, foot line and submit never give.

| Component | Layer | Draws | States |
| --- | --- | --- | --- |
| `Text` | atom | `TEXT.role.body`, `TEXT.role.meta`, `TEXT_STRONG.role.body`, `TEXT_STRONG.role.meta` | rest |
| `Button` | atom | `BUTTON`, `BUTTON_LABEL`, `ICON.fit.control`, `COUNT_LABEL`, `ICON_BUTTON`, `LINK`, `LINK_TARGET`, `TOOLTIP`, `LAYER_TOOLTIP`, `PAINT.kind.control`, `FLOW_IN`, `SWAP_IN`, `SWAP_OUT` | rest, hover, focus, active, disabled, pending |
| `Input` | atom | `FIELD_ALONE`, `FIELD_ALONE_LINE`, `FIELD_ALONE_ROW`, `FIELD_ALONE_ROW_AREA`, `FIELD_ALONE_LINE_AREA`, `FIELD_ALONE_UNDER`, `DEFINITION_NAME`, `FIELD_OPTIONAL`, `FIELD`, `FIELD_VALUE`, `FIELD_PLACEHOLDER`, `FIELD_UNIT`, `FIELD_GLYPH`, `FIELD_ERROR_LINE`, `TEXT_AREA`, `TEXT_AREA_BUDGET`, `TEXT_AREA_VALUE`, `OTP`, `OTP_BOX`, `OTP_DIGIT`, `TEXT.role.meta`, `FIGURES`, `ICON.fit.control`, `SPINNER`, `FLOW_IN`, `PAINT.kind.control` | rest, hover, focus, disabled, error, empty, pending |
| `Slider` | atom | `FIELD_ALONE`, `FIELD_ERROR_LINE`, `SLIDER`, `SLIDER_HEAD`, `SLIDER_LABEL`, `SLIDER_VALUE`, `SLIDER_TRACK`, `SLIDER_FILL`, `SLIDER_REST`, `SLIDER_THUMB`, `PAINT.kind.control` | rest, hover, focus, active, disabled |
| `Switch` | atom | `FIELD_ALONE`, `FIELD_ALONE_LINE`, `DEFINITION_NAME`, `FIELD_OPTIONAL`, `FIELD_ERROR_LINE`, `SWITCH`, `SWITCH_THUMB`, `PAINT.kind.control` | rest, hover, focus, active, disabled, selected |
| `Pane` | layout | `TITLE_CODE`, `PAGE_WITHIN`, `PAGE_WITHIN_SEP`, `PAGE_HEAD`, `PAGE_HEAD_SPACE`, `PAGE_TOP_BAR`, `PAGE_TOP_BAR_START`, `PAGE_TOP_BAR_END`, `PAGE_TITLE_FLOOR`, `PAGE_CONTEXT`, `TEXT.role.title`, `PAGE_BODY`, `ROWS_MEASURED`, `FOOT_DOCKED`, `PAGE_BODY_OVER_FOOT`, `PAGE_BODY_TOAST_SPACE`, `PAGE_BODY_UNDER_TOAST`, `ICON_BUTTON.fit.body`, `ICON_BUTTON_DESTRUCTIVE`, `EMPTY_COLUMN`, `EMPTY_TEXT`, `EMPTY_LINE`, `EMPTY_PART`, `EMPTY_SENTENCE`, `EMPTY_MARK`, `ICON.fit.control`, `TEXT.role.heading`, `TEXT.role.meta`, `PAINT.kind.glyphs`, `SCRAMBLE`, `PAINT.kind.control`, `BLOCK_IN`, `ITEM_HEADER`, `ITEM_HEADER_PICTURE`, `ITEM_OVERLINE`, `ICON.fit.body`, `IMAGE.fit.thumb`, `IMAGE.state.rest`, `IMAGE.state.loading`, `IMAGE.state.error`, `IMAGE_PICTURE.fit.thumb`, `IMAGE_FAILED_INK`, `ITEM_FACT`, `WORD_ACT`, `ICON.fit.meta`, `STATUS`, `STATUS_DOT`, `STATUS_SPINNER`, `STATUS_LABEL`, `SPINNER`, `SPINNER_TRACK`, `SPINNER_ARC`, `COUNT`, `COUNT_LABEL`, `PAINT.kind.box`, `CARD_PART`, `BUTTON.act.secondary`, `BUTTON.fit.body`, `BUTTON_LABEL.act.secondary` | rest, loading, empty, error, busy, stale, paused |
| `Gate` | layout | `BLOCK_IN`, `GATE`, `GATE_COLUMN`, `GATE_STEP`, `GATE_LOCKUP`, `GATE_LOCKUP_ROW`, `GATE_LOGO`, `STEP_COUNT`, `STEP_COUNT_SEGMENTS`, `STEP_COUNT_SEGMENT`, `TEXT.role.title`, `TEXT.role.meta`, `TEXT.role.body`, `TEXT_STRONG.role.body`, `BUTTON.act.primary`, `BUTTON.fit.body`, `BUTTON_LABEL.act.primary` | rest |
| `Section` | layout | `SECTION`, `DROP_ON`, `DROP_LINE`, `SECTION_HEAD`, `PAGE_TITLE_FLOOR`, `SECTION_HEAD_ROW`, `SECTION_ACTS`, `SECTION_BODY`, `SECTION_TITLE`, `SECTION_LABEL`, `SECTION_TOGGLE`, `TEXT.role.heading`, `TEXT.role.meta`, `TEXT.role.body`, `TEXT_STRONG.role.body`, `EMPTY_COLUMN`, `EMPTY_TEXT`, `EMPTY_LINE`, `EMPTY_SENTENCE`, `CARD_PART`, `EMPTY_MARK`, `ICON.fit.control`, `ICON.fit.body`, `COUNT`, `COUNT_LABEL`, `BUTTON.act.secondary`, `BUTTON.act.destructive`, `BUTTON_LABEL.act.secondary`, `BUTTON_LABEL.act.destructive`, `PAINT.kind.glyphs`, `SCRAMBLE`, `PAINT.kind.control`, `TEXT.role.caption`, `LINE_BOX.role.meta`, `CHEVRON`, `GROUP`, `LIST_BAND`, `BLOCK_IN`, `CODE_NAME`, `ROW.state.rest`, `ROW.state.highlighted`, `ROW.state.pressed`, `ROW.state.selected`, `ROW.state.selected-hover`, `ROW_TITLE`, `ROW_INLINE`, `ROW_MARK`, `ROW_CURRENT_BAR`, `ROW_PROGRESS`, `METER_TRACK`, `METER_FILL`, `ROW_STEPS`, `ROW_STEP`, `TREE_RAIL`, `TREE_BLEED`, `ROW_LEADING`, `ROW_LEADING_STATUS`, `ROW_TEXT`, `ROW_END`, `ROW_TEXT_FLOOR`, `ROW_META_LINE`, `ROW_TRAILING`, `ROW_MARKS`, `ROW_WARNING`, `LOCK_GLYPH`, `ROW_ACTS`, `CHANGE_MARK`, `CHECKBOX`, `CHECKBOX_MARK`, `ICON`, `AVATAR`, `AVATAR_LABEL`, `STATUS`, `STATUS_DOT`, `STATE_CHIP`, `STATE_CHIP_LABEL`, `STATUS_SPINNER`, `STATUS_LABEL`, `SPINNER`, `SPINNER_TRACK`, `SPINNER_ARC`, `BUSY_GLYPHS`, `MENU`, `MENU_GROUP`, `MENU_LABEL`, `CHIP`, `CHIP_DOT`, `CHIP_LABEL`, `FIELD.trailing.none`, `FIELD.state.rest`, `FIELD.state.error`, `FIELD_VALUE.kind.text`, `FIELD_PLACEHOLDER`, `ROW_ENTRY`, `FIELD_ERROR_LINE`, `LINE_BOX.role.body`, `PAINT.kind.box`, `FLOW_IN`, `DEFINITION_BOX`, `DEFINITION_LINE`, `DEFINITION_UNDER`, `DEFINITION_LABEL`, `DEFINITION_NAME`, `DEFINITION_VALUE`, `DEFINITION_ABSENT`, `ROW_RETRY`, `TEXT.role.code`, `LINK.fit.inline`, `FILE_COUNT`, `FILE_COUNT_YIELD`, `FILE_COUNTS`, `FILE_PATH`, `FILE_PATH_PART`, `SWAP_IN`, `SWAP_OUT` | rest, hover, focus, active, disabled, loading, empty, error, busy, stale, paused, more, selected |
| `Card` | layout | `CARD_PART`, `CARD_BODY` | rest |
| `Form` | layout | `BLOCK_IN`, `FORM_FOOT`, `FORM_GROUP`, `FORM_FOOT_STUCK`, `ROWS`, `CARD`, `LIST_BAND`, `TEXT.role.heading`, `TEXT.role.meta`, `FIELD_ERROR_LINE`, `FIELD_OPTIONAL`, `FIELD_SPLIT`, `FIELD_SPLIT_TEXT`, `FIELD_SPLIT_VALUE`, `FIELD_SPLIT_FREE`, `FORM_FIELD_SUMMARY_GLYPH`, `ROW.state.rest`, `DEFINITION_BOX`, `DEFINITION_LINE`, `DEFINITION_UNDER`, `DEFINITION_LABEL`, `DEFINITION_NAME`, `DEFINITION_VALUE`, `ROW_END`, `CHANGE_MARK`, `ICON.fit.body`, `ICON.fit.meta`, `LINE_BOX.role.body`, `TEXT.role.body`, `TEXT_STRONG.role.body`, `PAINT.kind.control`, `FLOW_IN`, `ACTION_BAR`, `ACTION_BAR_ACTS`, `BUTTON.act.primary`, `BUTTON.fit.body`, `BUTTON.fit.field`, `BUTTON_LABEL.act.primary` | rest, loading, empty, error, busy, stale, paused, disabled, pending |
| `Toolbar` | layout | `TOOLBAR`, `TOOLBAR_TABS`, `TOOLBAR_ROW`, `TOOLBAR_LINE`, `TOOLBAR_SEARCH`, `TOOLBAR_CHIPS`, `TOOLBAR_FILTERS`, `TOOLBAR_FILTERS_POPOVER`, `POPOVER`, `LAYER_POPOVER` | rest |
| `Columns` | layout | `COLUMNS` | rest |
| `Shell` | layout | `SHELL_SIDEBAR`, `SHELL_RAIL`, `SHELL_CONTAINER`, `SHELL_RAIL_REGION`, `SHELL_SIDEBAR_REGION`, `SHELL_RAIL_PANEL`, `SHELL_COLUMN_AT`, `SHELL_RAIL_ENTRY`, `SHELL_RAIL_GLYPH`, `SHELL_RAIL_MOTION`, `SHELL_COLUMN_MOTION`, `SHELL_PAGE_SLIDE`, `SHELL_COLUMN_FLOAT`, `SHELL_INSET`, `SHELL_LAYER`, `SHELL_LOCKUP`, `SHELL_COLUMN`, `SHELL_BANNER`, `SWITCHER_REGION`, `SWITCHER_ROOM`, `SWITCHER`, `SHELL_PLACES`, `SHELL_GROUP_LABEL`, `SHELL_FOOT`, `PLACE_ROW`, `PLACE_ROW_GLYPH`, `PLACE_NEST`, `DROP_ON`, `DROP_LINE`, `DRAG_GHOST`, `SHELL_TAB_BAR`, `PLACE_TAB`, `PLACE_TAB_LABEL`, `TOASTS`, `TEXT.role.body`, `TEXT_STRONG.role.body`, `TEXT.role.meta`, `ICON_BUTTON.fit.body`, `CHEVRON`, `ICON.fit.body`, `ICON.fit.control`, `COUNT`, `COUNT_LABEL` | rest, hover, focus, active, selected |
| `Sheet` | shared | `BLOCK_IN`, `SHEET`, `SHEET_DESKTOP`, `SHEET_CENTERED`, `SHEET_HEAD`, `SHEET_HEAD_ROW`, `SHEET_PARTS`, `SHEET_PARTS_END`, `SHEET_FOOT`, `SHEET_DOCKED_HEAD`, `SHEET_DOCKED_BODY`, `SHEET_DOCKED_FOOT`, `SHEET_DOCKED_FLOOR`, `THREAD_COLUMN`, `SCRIM`, `LAYER_CARD`, `LAYER_SHEET_BOTTOM`, `LAYER_SCRIM`, `TEXT.role.heading`, `TEXT.role.body`, `TEXT_STRONG.role.body`, `TEXT.role.meta`, `FIELD_ERROR_LINE`, `ICON_BUTTON.fit.body`, `BUTTON.act.primary`, `BUTTON_LABEL.act.primary`, `PAINT.kind.control`, `FLOW_IN` | rest, disabled, loading, pending, empty, error, busy, stale, paused |
| `ActionBar` | shared | `ACTION_BAR`, `ACTION_BAR_ACTS`, `ACTION_BAR_CHOSEN`, `ACTION_BAR_CHOSEN_COLUMN`, `ACTION_BAR_ALL`, `BUTTON`, `BUTTON_LABEL`, `TEXT.role.meta`, `FIELD_ERROR_LINE`, `PENDING_BAR`, `FLOW_IN` | rest, disabled, pending, error |
| `Picker` | shared | `FIELD_ALONE`, `FIELD_ALONE_LINE`, `FIELD_ALONE_ROW`, `FIELD_ALONE_ROW_AREA`, `FIELD_ALONE_LINE_AREA`, `FIELD_ALONE_UNDER`, `DEFINITION_NAME`, `FIELD_OPTIONAL`, `FIELD_ERROR_LINE`, `FIELD_QUIET`, `PICKER`, `HAIRLINE`, `ROW_LEADING`, `AVATAR`, `AVATAR_LABEL`, `WORD_ACT`, `PICKER_VALUE`, `ICON.fit.meta`, `CHIP`, `CHIP_DOT`, `CHIP_LABEL`, `FIELD.trailing.none`, `FIELD.state.rest`, `FIELD.state.error`, `FIELD_VALUE.kind.text`, `FIELD_VALUE.kind.search`, `FIELD_PLACEHOLDER`, `FIELD_GLYPH`, `CHIPS_RUN`, `CHIPS_TRIGGER`, `ICON.fit.control`, `PICKER_EMPTY`, `POPOVER`, `LAYER_POPOVER`, `PICKER_POPOVER`, `ROW.state.rest`, `ROW.state.highlighted`, `ROW.state.pressed`, `OPTION_ROW`, `TEXT.role.body`, `TEXT.role.meta`, `ICON.fit.body`, `BUTTON.act.quiet`, `BUTTON_LABEL.act.quiet`, `PAINT.kind.control`, `CHEVRON`, `BLOCK_IN`, `OPTION_LIST`, `OPTION_GROUP_LABEL`, `TEXT_STRONG.role.meta`, `OPTION_LINE`, `LINE_BOX.role.body`, `LINE_BOX.role.meta`, `CHECKBOX`, `CHECKBOX_MARK`, `OPTION_RADIO`, `OPTION_RADIO_DOT`, `ROW_TITLE_LINE`, `ROW_META_LINE`, `CHIP.family.neutral`, `CHIP_LABEL.family.neutral`, `OPTION_CHILDREN`, `OPTION_INDENT`, `PAINT.kind.glyphs`, `SCRAMBLE`, `FLOW_IN`, `SEGMENTED_CONTROL`, `SEGMENT`, `SEGMENT_GROUND`, `SEGMENT_TRACK`, `SEGMENT_CHOSEN`, `SEGMENT_IDLE`, `SEGMENT_LABEL` | rest, hover, focus, active, loading, selected, disabled, error |
| `Toast` | shared | `TOAST`, `LAYER_TOAST`, `TOAST_STATE`, `ICON.fit.body`, `TEXT.role.body`, `BUTTON.act.secondary`, `BUTTON_LABEL.act.secondary` | rest |
| `Banner` | shared | `BLOCK_IN`, `BANNER`, `BANNER_ROW`, `BANNER_MAIN`, `BANNER_GLYPH`, `PENDING_FILL`, `PENDING_LEFT`, `ICON.fit.body`, `TEXT.role.body`, `TEXT.role.meta`, `BUTTON.act.secondary`, `BUTTON_LABEL.act.secondary`, `PAINT.kind.box`, `PAINT.kind.glyphs`, `SCRAMBLE`, `PAINT.kind.control` | rest, disabled, pending |
| `Prose` | content | `LINE_BOX.role.body`, `LINK.fit.inline`, `PROSE`, `PROSE_BLOCKS`, `PROSE_CODESPAN`, `PROSE_EMPHASIS`, `PROSE_ITEM`, `PROSE_LIST`, `PROSE_MARKER`, `PROSE_PART`, `PROSE_QUOTE`, `PROSE_RULE`, `PROSE_STRIKE`, `TEXT.role.body`, `PAINT.kind.glyphs`, `SCRAMBLE`, `TEXT.role.heading`, `TEXT_STRONG.role.body` | rest, loading |
| `Code` | content | `CODE_ACT`, `CODE_FOLD`, `CODE_HEAD`, `CODE_TEXT`, `CODE_UNDER_HEAD`, `CARD`, `ICON.fit.control`, `ICON.fit.meta`, `ICON_BUTTON.fit.body`, `PAINT.kind.control`, `PAINT.kind.glyphs`, `SCRAMBLE`, `TEXT.role.code`, `TEXT.role.meta` | rest, hover, focus, active, loading |
| `Diff` | content | `CARD`, `DIFF_CODE`, `DIFF_GUTTER`, `DIFF_HANG`, `DIFF_HUNK`, `DIFF_LINE`, `DIFF_MARK`, `PAINT.kind.glyphs`, `SCRAMBLE`, `PROSE_DIFF_BODY`, `PROSE_DIFF_RUN`, `PROSE_DIFF_TEXT`, `TEXT.role.body` | rest, loading, empty, error |
| `Table` | content | `CHECKBOX`, `CHECKBOX_MARK`, `CHANGE_MARK`, `CHIP.family.teal`, `CHIP.trailing.none`, `ROW_CURRENT_BAR`, `CHIP_LABEL.family.teal`, `FIELD.state.rest`, `FIGURES`, `ICON.fit.meta`, `LOCK_GLYPH`, `SPINNER`, `SPINNER_ARC`, `SPINNER_TRACK`, `STATUS`, `STATUS_DOT`, `STATUS_LABEL`, `STATUS_SPINNER`, `ROW_WARNING`, `TABLE`, `TABLE_CELL`, `TABLE_CHANGE`, `TABLE_NAME`, `TABLE_CHANGE_VALUE.kind.added`, `TABLE_CHANGE_VALUE.kind.after`, `TABLE_CHANGE_VALUE.kind.before`, `TABLE_CHANGE_VALUE.kind.removed`, `CARD`, `TABLE_FROZEN`, `TABLE_FROZEN_CELL`, `TABLE_HEAD`, `TABLE_HEAD_LABEL`, `TABLE_ROW`, `ROW_ACTS`, `DROP_LINE`, `TEXT.role.body`, `TEXT.role.code`, `TEXT.role.meta`, `TEXT_STRONG.role.body`, `PAINT.kind.box`, `PAINT.kind.glyphs`, `SCRAMBLE`, `PAINT.kind.control`, `CHEVRON`, `ICON_BUTTON.fit.body`, `MENU.lines.popover`, `MENU_GROUP.place.first`, `MENU_LABEL.kind.act`, `POPOVER`, `LAYER_POPOVER`, `OPTION_ROW` | rest, hover, focus, active, loading, empty, error, selected, more |
| `Rules` | content | `BLOCK_IN`, `ICON.fit.meta`, `RULES`, `RULE_ROW`, `RULE_CARD`, `RULE_ARROW`, `TEXT.role.meta` | rest |
| `Stages` | content | `BLOCK_IN`, `ICON.fit.meta`, `LINE_BOX.role.body`, `LINE_BOX.role.meta`, `STAGE`, `STAGE_CHECK`, `STAGE_CROSS`, `STAGE_MARK`, `STAGE_RAIL`, `STAGE_ROW`, `STAGE_WORDS`, `TEXT.role.meta`, `PAINT.kind.control`, `PAINT.kind.glyphs`, `SCRAMBLE`, `FLOW_IN`, `SWAP_IN`, `SWAP_OUT` | rest, loading |
| `Stats` | content | `LINK_TARGET`, `COUNT_LINKS`, `FIGURES`, `LINK.fit.standalone`, `PAINT.kind.glyphs`, `SCRAMBLE`, `STATS`, `STATS_CELL`, `STATS_EDGE`, `STATS_FIGURE`, `STATS_OPENS`, `ICON.fit.meta`, `TEXT.role.figure`, `TEXT.role.meta`, `SWAP_IN`, `SWAP_OUT`, `LINE_BOX.role.body`, `LINE_BOX.role.meta`, `METER`, `METER_FILL`, `METER_MARK`, `METER_TRACK`, `ROW_RETRY`, `ICON.fit.body`, `SPINNER`, `SPINNER_TRACK`, `SPINNER_ARC`, `PAINT.kind.box`, `TRAVEL_X` | rest, loading, error |
| `BarChart` | content | `CHART`, `CHART_BAND`, `CHART_BODY`, `CHART_FILL`, `CHART_GRID`, `CHART_HEAD`, `CHART_KEY`, `CHART_KEYS`, `CHART_KEY_DOT`, `CHART_MAIN`, `CHART_BAR`, `CHART_LEVEL`, `CHART_DOT`, `CHART_PARTIAL`, `CHART_SELECTED`, `CHART_TICK_LANE`, `CHART_TOTAL`, `FIGURES`, `LINE_BOX.role.meta`, `TEXT.role.body`, `TEXT.role.meta`, `TEXT_STRONG.role.body`, `PAINT.kind.box`, `PAINT.kind.glyphs`, `SCRAMBLE`, `SWAP_IN`, `SWAP_OUT` | rest, loading, empty, error |
| `Dock` | content | `DOCK`, `DOCK_BAR`, `DOCK_TEXT`, `DOCK_TIME`, `DOCK_VOLUME`, `DOCK_PROGRESS`, `IMAGE.fit.mini`, `TEXT.role.body`, `TEXT_STRONG.role.body`, `TEXT.role.meta`, `ICON_BUTTON.fit.body`, `ICON_BUTTON_PRIMARY`, `ICON.fit.control`, `ICON.fit.meta`, `WAVEFORM_BAR`, `SLIDER_TRACK`, `SLIDER_FILL`, `SLIDER_REST`, `SLIDER_THUMB` | rest, error |
| `Waveform` | content | `WAVEFORM_BAR`, `WAVEFORM_RECORD` | rest, hover, focus, active |
| `Thread` | content | `THREAD`, `THREAD_COLUMN`, `FOOT_DOCKED`, `THREAD_LATEST`, `STREAM_LATEST`, `BLOCK_IN`, `CHIP.family.neutral`, `CHIP_LABEL.family.neutral`, `IMAGE.fit.thumb`, `IMAGE_PICTURE.fit.thumb`, `MESSAGE_ATTACHMENTS`, `ICON.fit.meta`, `LINE_BOX.role.body`, `LINE_BOX.role.meta`, `MESSAGE`, `MESSAGE_BUBBLE`, `MESSAGE_HEAD`, `MESSAGE_LINE`, `MESSAGE_OPEN`, `MESSAGE_ENTRY`, `CARD`, `MESSAGE_CODE`, `MESSAGE_FOLD`, `PAINT.kind.glyphs`, `SCRAMBLE`, `TEXT.role.body`, `TEXT.role.meta`, `TEXT.role.code`, `TEXT_STRONG.role.body`, `CHEVRON`, `STREAM_IN`, `BUTTON.act.primary`, `BUTTON.act.secondary`, `BUTTON_LABEL.act.primary`, `BUTTON_LABEL.act.secondary`, `CHIP.trailing.remove`, `REMOVE_HIT`, `FIELD.state.rest`, `FIELD.trailing.none`, `FIELD_VALUE.kind.text`, `ICON.fit.control`, `IMAGE_REMOVE`, `IMAGE_REMOVE_DISC`, `MESSAGE_ATTACH_REGION`, `MESSAGE_INPUT`, `MESSAGE_INPUT_BOX`, `MESSAGE_INPUT_CHIPS`, `MESSAGE_INPUT_FIELD_CHIPS`, `MESSAGE_INPUT_FIELD_VALUE`, `MESSAGE_INPUT_FOOT`, `MESSAGE_INPUT_ROW`, `MESSAGE_INPUT_TEXT`, `MESSAGE_INPUT_VALUE`, `MESSAGE_NOTICE`, `MESSAGE_NOTICE_TEXT`, `SPINNER`, `SPINNER_ARC`, `SPINNER_TRACK`, `FLOW_IN` | rest, loading, empty, error, streaming, hover, focus, active, disabled |
| `Image` | content | `PAINT.kind.box`, `IMAGE.fit.thumb`, `IMAGE.fit.content`, `IMAGE.state.rest`, `IMAGE.state.loading`, `IMAGE.state.error`, `IMAGE_PICTURE.fit.thumb`, `IMAGE_PICTURE.fit.content`, `IMAGE_FULL`, `IMAGE_CLOSE`, `IMAGE_FAILED_INK`, `ICON.fit.body`, `ICON_BUTTON.fit.body`, `TEXT.role.meta`, `SCRIM`, `LAYER_CARD`, `LAYER_SCRIM` | rest, hover, focus, active, loading, error |
| `Gallery` | content | `PAINT.kind.box`, `GALLERY`, `GALLERY_TILE`, `IMAGE.fit.tile`, `IMAGE_PICTURE.fit.tile`, `IMAGE_FULL`, `IMAGE_CLOSE`, `IMAGE_FAILED_INK`, `ICON.fit.body`, `ICON_BUTTON.fit.body`, `TEXT.role.meta`, `SCRIM`, `LAYER_CARD`, `LAYER_SCRIM` | rest, hover, focus, active, loading, error |
| `QrCode` | content | `PAINT.kind.box`, `QR_CODE`, `QR_CODE_INK`, `QR_CODE_FAILED` | rest, loading |
| `Canvas` | content, web only | `PAINT.kind.box`, `PAINT.kind.glyphs`, `SCRAMBLE`, `CANVAS_GROUND`, `CANVAS_NODE`, `CANVAS_NODE_TEXT`, `CANVAS_NODE_GLYPH`, `CANVAS_NODE_MARK`, `CANVAS_NODE_INK`, `CANVAS_NODE_NAME`, `CANVAS_PORT`, `CANVAS_PORT_HIT`, `CANVAS_GROUP`, `CANVAS_GROUP_HEAD`, `CANVAS_ZOOM`, `LIFT`, `PATH_TONE`, `FLOW_IN`, `BLOCK_IN`, `ICON.fit.meta`, `ICON.fit.body`, `ICON_BUTTON.fit.body`, `BUTTON.act.quiet`, `BUTTON.fit.body`, `BUTTON_LABEL.act.quiet`, `COUNT`, `COUNT_LABEL`, `CHIP.family.neutral`, `CHIP.trailing.none`, `CHIP_LABEL.family.neutral`, `STATUS`, `STATUS_DOT`, `STATUS_SPINNER`, `STATUS_LABEL`, `SPINNER`, `SPINNER_TRACK`, `SPINNER_ARC` | rest, selected, loading, empty, error |

A component owns the tokens it may draw: a class set it draws that spells a type role, a colour, a radius, a spacing role, a size or a shadow outside its row is a contract error. A colour ending in `-` is a family (`chip-` is every chip role).

| Component | Roles | Colours | Radii | Spacing | Sizes | Elevation |
| --- | --- | --- | --- | --- | --- | --- |
| `Text` | `body`, `meta` | `ink-body`, `ink-meta` | none | none | `measure` | none |
| `Button` | `body`, `meta`, `caption` | `skeleton`, `act-`, `on-act-`, `accent-ink`, `edge`, `ink-body`, `ink-meta`, `danger`, `wash-hover`, `wash-press`, `fill-disabled`, `ink-disabled`, `ring`, `raised`, `edge-raised` | `control` | `gap`, `pad` | `control`, `icon-control`, `target`, `hairline`, `measure-short` | `float` |
| `Input` | `body`, `code`, `meta`, `caption`, `heading` | `skeleton`, `surface`, `edge`, `edge-hover`, `edge-error`, `ink-body`, `ink-meta`, `ink-error`, `fill-disabled`, `ink-disabled`, `ring` | `control` | `gap`, `pad` | `icon-control`, `measure-short`, `line-body`, `icon` | none |
| `Slider` | `body`, `meta` | `skeleton`, `ink-body`, `ink-meta`, `toggle-`, `edge`, `edge-strong`, `surface`, `wash-hover`, `wash-press`, `fill-disabled`, `ink-disabled`, `ring` | `full`, `chip` | `gap`, `stack`, `pad` | `target`, `hairline`, `icon-meta`, `measure-short` | none |
| `Switch` | none | `skeleton`, `switch-`, `toggle-`, `fill-disabled`, `ink-disabled`, `ring` | `full` | none | `icon-control`, `icon-meta`, `target` | none |
| `Pane` | `title`, `heading`, `body`, `meta`, `caption` | `skeleton`, `ink-body`, `ink-meta`, `ink-mark`, `edge`, `edge-raised`, `raised`, `wash-hover`, `wash-press`, `fill-neutral`, `accent-ink`, `ok`, `warn`, `ring`, `chip-amber`, `danger`, `edge-strong` | `card`, `control`, `chip`, `full` | `gap`, `page`, `section`, `stack`, `pad` | `icon-meta`, `control`, `icon-control`, `measure`, `measure-short`, `target`, `list`, `region-min`, `empty`, `dot`, `icon` | none |
| `Gate` | `title`, `meta`, `body` | `ink-body`, `ink-meta`, `surface`, `fill-neutral`, `act-accent`, `on-act-accent` | `full`, `control` | `page`, `section`, `stack`, `gap`, `pad` | `auth`, `line-body`, `empty`, `control`, `icon-control` | none |
| `Section` | `heading`, `meta`, `body`, `caption`, `code` | `accent`, `ink-body`, `ink-meta`, `edge`, `skeleton`, `wash-hover`, `wash-press`, `ring`, `danger`, `fill-neutral`, `band`, `ink-mark`, `surface`, `ink-disabled`, `ink-error`, `edge-error`, `wash-selected`, `wash-selected-hover`, `accent-ink`, `ok`, `warn`, `chip-amber`, `avatar-`, `chip-`, `fill-disabled`, `edge-strong`, `toggle-on`, `toggle-on-hover`, `on-accent` | `row`, `control`, `chip`, `card`, `full` | `gap`, `stack`, `pad` | `icon-meta`, `icon`, `target`, `empty`, `control`, `icon-control`, `line-body`, `dot`, `measure-short`, `row`, `figures`, `measure`, `hairline` | none |
| `Card` | none | `edge`, `surface` | `card` | `pad`, `stack` | none | none |
| `Form` | `heading`, `body`, `meta` | `edge`, `ink-body`, `ink-meta`, `raised`, `skeleton`, `ink-error`, `ink-disabled`, `ok`, `warn`, `chip-amber`, `danger`, `act-accent`, `on-act-accent`, `act-danger`, `on-act-danger`, `wash-hover`, `wash-press`, `group` | `control`, `full` | `stack`, `section`, `gap`, `pad` | `measure`, `icon`, `icon-meta`, `control`, `target`, `measure-short`, `hairline` | none |
| `Toolbar` | none | `edge`, `raised`, `edge-raised` | `popover` | `gap`, `stack` | `column` | `float` |
| `Columns` | none | none | none | `stack`, `page`, `section` | `column` | none |
| `Shell` | `body`, `meta`, `caption`, `code` | `canvas`, `surface`, `edge`, `ink-body`, `ink-meta`, `wash-hover`, `wash-press`, `wash-selected`, `wash-selected-hover`, `accent`, `ink-mark`, `ring`, `raised`, `edge-raised`, `edge-strong`, `toggle-` | `row`, `control`, `chip`, `full` | `gap`, `badge`, `pad`, `stack`, `page` | `sidebar`, `target`, `line-body`, `hairline`, `icon`, `icon-meta`, `icon-control`, `control`, `figures`, `popover`, `measure-short` | `float` |
| `Sheet` | `heading`, `body`, `meta` | `skeleton`, `scrim`, `raised`, `edge-raised`, `edge`, `ink-body`, `ink-meta`, `ink-error`, `act-accent`, `on-act-accent` | `sheet`, `control` | `gap`, `pad`, `stack`, `section`, `page` | `sheet`, `dialog`, `measure`, `control`, `row` | `modal` |
| `ActionBar` | `body`, `meta` | `act-`, `on-act-`, `edge`, `ink-body`, `ink-meta`, `ink-error`, `danger`, `wash-hover`, `wash-press`, `fill-disabled` | `control` | `gap`, `pad` | `control`, `target` | none |
| `Picker` | `body`, `meta`, `caption` | `skeleton`, `ink-body`, `ink-meta`, `ink-mark`, `ink-disabled`, `surface`, `edge`, `edge-hover`, `edge-error`, `edge-strong`, `fill-disabled`, `raised`, `avatar-`, `chip-`, `edge-raised`, `wash-hover`, `wash-press`, `wash-selected`, `wash-selected-hover`, `group`, `toggle-on`, `on-accent`, `ring` | `full`, `control`, `popover`, `row`, `card`, `chip` | `gap`, `pad` | `icon-meta`, `target`, `row`, `popover`, `line-body`, `hairline`, `measure-short`, `icon`, `icon-control`, `dot` | `float` |
| `Toast` | `body` | `raised`, `edge-raised`, `edge`, `ink-body`, `ink-meta`, `ok`, `warn`, `chip-amber`, `danger` | `card`, `control` | `pad`, `gap` | `toast`, `icon` | `float` |
| `Banner` | `body`, `meta` | `ink-body`, `ink-meta`, `accent-soft`, `accent-ink`, `warn-soft`, `warn`, `danger-soft`, `danger`, `skeleton` | `control`, `chip` | `pad`, `gap` | `icon` | none |
| `Prose` | `body`, `heading`, `code` | `ink-body`, `ink-meta`, `fill-neutral`, `accent-ink`, `edge-strong`, `edge`, `skeleton` | `chip` | `section`, `gap`, `stack`, `pad` | `measure`, `icon` | none |
| `Code` | `code`, `meta` | `edge`, `surface`, `ink-body`, `ring`, `ink-meta`, `wash-hover`, `skeleton`, `wash-press` | `card`, `control`, `chip` | `pad`, `gap` | `control`, `icon-control`, `target`, `icon-meta` | none |
| `Diff` | `code`, `body` | `edge`, `surface`, `group`, `ink-meta`, `ink-body`, `danger-soft`, `ok-soft`, `ok`, `skeleton` | `card`, `chip` | `gap`, `pad` | `figures`, `measure` | none |
| `Table` | `body`, `meta`, `code`, `caption` | `edge`, `ink-meta`, `ink-body`, `ring`, `chip-teal-soft`, `chip-teal-ink`, `toggle-on`, `on-accent`, `ok`, `wash-hover`, `accent-ink`, `edge-strong`, `surface`, `danger`, `warn`, `chip-amber`, `wash-press`, `wash-selected`, `wash-selected-hover`, `edge-hover`, `toggle-on-hover`, `skeleton`, `ok-soft`, `danger-soft`, `fill-disabled`, `ink-disabled`, `accent`, `raised`, `edge-raised` | `full`, `chip`, `control`, `popover`, `row` | `pad`, `gap`, `page` | `measure`, `target`, `icon-meta`, `row`, `icon-control`, `dot`, `icon`, `line-body`, `hairline`, `popover` | `float` |
| `Rules` | `meta` | `ink-meta`, `ink-disabled` | none | `gap`, `pad` | `icon-meta` | none |
| `Stages` | `body`, `meta` | `ink-body`, `ink-meta`, `edge`, `edge-strong`, `accent-ink`, `canvas`, `danger`, `skeleton` | `full`, `chip` | `gap` | `icon-meta` | none |
| `Stats` | `figure`, `meta`, `body` | `edge`, `surface`, `ink-body`, `ink-meta`, `accent-ink`, `skeleton`, `wash-hover`, `wash-press`, `fill-neutral`, `chip-amber`, `danger`, `ring` | `card`, `chip`, `full` | `gap`, `pad` | `target`, `hairline`, `icon` | none |
| `BarChart` | `body`, `meta` | `ink-body`, `ink-meta`, `edge`, `skeleton`, `chart-` | `full`, `chip` | `stack`, `gap` | `control`, `dot`, `figures`, `measure-short`, `target` | none |
| `Dock` | `body`, `meta`, `code` | `surface`, `edge`, `ink-body`, `ink-meta`, `danger`, `toggle-`, `act-accent`, `on-act-accent`, `skeleton`, `group`, `edge-strong`, `ring` | `chip`, `control`, `full` | `gap`, `badge`, `page` | `control`, `figures`, `hairline`, `icon-meta`, `icon-control`, `line-body`, `measure-short` | none |
| `Waveform` | none | `toggle-`, `edge-strong`, `ink-body`, `ring` | `control` | none | `control` | none |
| `Thread` | `meta`, `body`, `code`, `caption` | `raised`, `edge`, `edge-raised`, `ink-meta`, `fill-neutral`, `ink-body`, `surface`, `skeleton`, `wash-hover`, `ring`, `wash-press`, `chip-`, `act-accent`, `on-act-accent`, `fill-disabled`, `ink-disabled`, `edge-hover`, `chip-neutral-soft`, `chip-neutral-ink` | `control`, `card`, `chip`, `full` | `section`, `page`, `gap`, `pad` | `icon-meta`, `measure`, `row`, `target`, `figures`, `measure-short`, `line-body`, `control`, `hairline`, `icon-control`, `icon` | `float` |
| `Image` | `meta` | `edge`, `edge-hover`, `ink-body`, `skeleton`, `group`, `ink-meta`, `raised`, `scrim` | `control`, `card` | `page`, `gap` | `line-body`, `icon`, `control` | `float` |
| `Gallery` | `meta` | `edge`, `edge-hover`, `ink-body`, `skeleton`, `group`, `ink-meta`, `raised`, `scrim` | `control`, `card` | `page`, `gap`, `badge` | `line-body`, `icon`, `control` | `float` |
| `QrCode` | none | `qr-tile`, `qr-ink`, `skeleton` | `card` | none | `line-body` | none |
| `Canvas` | `body`, `meta`, `caption` | `skeleton`, `canvas`, `group`, `surface`, `edge`, `edge-strong`, `edge-error`, `selected-outline`, `edge-hover`, `grid`, `ring`, `ink-body`, `ink-meta`, `ink-disabled`, `fill-neutral`, `accent-ink`, `accent-soft`, `accent-edge`, `warn-soft`, `ok`, `warn`, `chip-amber`, `danger`, `chip-` | `card`, `control`, `full`, `chip` | `gap`, `pad`, `section`, `page` | `icon-meta`, `node`, `target`, `control`, `dot`, `icon`, `measure-short`, `measure` | `float` |

### Motion

Durations are read as `duration-<rung>`; every rung is 0 under `prefers-reduced-motion: reduce`. A box's size or place never animates through layout (width, height, top, left, margin, padding, a grid track): it moves by a transform. Colour, opacity, transform, clip-path and filter may transition. A navigation, a read's first answer and a block the viewer adds or removes land at once. A spinner loops at 800 ms outside the scale and keeps turning under reduced motion. An animation that carries state rather than motion (a scroll-driven one that decides whether a name stands) is `!important` in a cascade layer, so a stable-shot setup that switches motion off with an unlayered `animation: none !important` does not reach it.

| Duration | Value | Times |
| --- | --- | --- |
| `instant` | 100 ms | press feedback |
| `fast` | 150 ms | the switch thumb |
| `base` | 200 ms | a popover, a menu or a toast entering |
| `slow` | 300 ms | a sheet or a dialog moving in |

| Curve | Value | Eases |
| --- | --- | --- |
| `out` | `cubic-bezier(0.16, 1, 0.3, 1)` | what enters or answers a touch |
| `in` | `cubic-bezier(0.7, 0, 0.84, 0)` | what leaves |
| `in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | what moves between two places |

#### Moves

A component names the moves it makes in the roster's `motion` field: a class-set move (answer, give, toggle, layer, block, flow, value, wait) is a class set it draws, a hook move (follow, stream) a marker its source imports.

| Move | Answers |
| --- | --- |
| `answer` | a state's look eases in: hover, selected, disabled, open, error |
| `give` | a filled control scales to the press under the finger |
| `toggle` | a control's own value moves: a thumb, a mark, a ground |
| `layer` | what stands over the page enters and leaves |
| `block` | a block that arrives on its own fades in and pushes what follows at once |
| `flow` | a flow line appears in flow, fading in and pushing what follows |
| `value` | a measured value changes while shown: a fill, a figure, a mark |
| `wait` | a read that lasts shows it: the delay, the pulse, the spinner |
| `follow` | a gesture carries what it holds 1:1, and only its release eases |
| `stream` | text that arrives as it is written appears as it lands |

#### Motion tokens

Each is a CSS custom property on the web and a number in `deriveTheme().motion` and the phone's `tuned` record; the range is what the tuning bench allows. Under reduced motion every rung and `--tick` are 0 and the pulse stills; the wait and act delays hold.

| Token | Variable | Value | Range |
| --- | --- | --- | --- |
| `instant` | `--transition-duration-instant` | 100ms | 50ms to 200ms |
| `fast` | `--transition-duration-fast` | 150ms | 100ms to 300ms |
| `base` | `--transition-duration-base` | 200ms | 100ms to 400ms |
| `slow` | `--transition-duration-slow` | 300ms | 200ms to 600ms |
| `loop` | `--transition-duration-loop` | 800ms | 400ms to 2000ms |
| `pulse` | `--pulse` | 1600ms | 800ms to 4000ms |
| `tick` | `--tick` | 70ms | 30ms to 200ms |
| `press` | `--scale-press` | 0.97 | 0.9 to 1 |
| `lift` | `--scale-lift` | 1.02 | 1 to 1.1 |
| `fling` | `--follow-fling` | 0.5 | 0.2 to 1 |
| `reach` | `--follow-reach` | 0.4 | 0.2 to 0.6 |
| `waitDelay` | `--wait-delay` | 400ms | 0ms to 1000ms |
| `actDelay` | `--act-delay` | 300ms | 0ms to 1000ms |
| `waitMin` | `--wait-min` | 0ms | 0ms to 1000ms |

#### Motion per component

| Component | Moves |
| --- | --- |
| `Text` | none |
| `Button` | `answer`, `give`, `layer`, `flow`, `value`, `wait` |
| `Input` | `answer`, `flow`, `wait` |
| `Slider` | `answer`, `wait` |
| `Switch` | `answer`, `toggle`, `wait` |
| `Pane` | `answer`, `give`, `block`, `wait` |
| `Gate` | `answer`, `give`, `block` |
| `Section` | `answer`, `give`, `toggle`, `wait`, `block`, `flow`, `value` |
| `Card` | none |
| `Form` | `block`, `answer`, `give`, `flow`, `wait`, `value` |
| `Toolbar` | `block`, `layer` |
| `Columns` | none |
| `Shell` | `answer`, `give` |
| `Sheet` | `answer`, `give`, `layer`, `block`, `flow`, `wait`, `follow` |
| `ActionBar` | `answer`, `give`, `flow`, `wait` |
| `Picker` | `answer`, `give`, `toggle`, `layer`, `block`, `flow`, `wait` |
| `Toast` | `answer`, `give`, `layer`, `follow` |
| `Banner` | `answer`, `give`, `block`, `wait` |
| `Prose` | `answer`, `wait` |
| `Code` | `answer`, `give`, `wait` |
| `Diff` | `wait` |
| `Table` | `answer`, `toggle`, `wait` |
| `Rules` | `block` |
| `Stages` | `block`, `flow`, `value`, `wait` |
| `Stats` | `answer`, `value`, `wait` |
| `BarChart` | `value`, `wait` |
| `Dock` | none |
| `Waveform` | `follow` |
| `Thread` | `stream`, `answer`, `toggle`, `block`, `wait`, `give`, `flow` |
| `Image` | `answer`, `give`, `layer`, `wait` |
| `Gallery` | `answer`, `give`, `layer`, `wait` |
| `QrCode` | `wait` |
| `Canvas` | `answer`, `give`, `block`, `flow`, `wait`, `follow` |

## Do's and Don'ts

- Do pick the component that owns the shape before writing markup.
- Do set a knob to move a scale; don't set a token.
- Don't pass `class`, `className`, `classList` or `style` to a component; a look the matrices lack is a new matrix class set.
- Do use tokens only: no literal color, pixel size or arbitrary value.
- Do draw one `title` per screen, no `heading` inside a row, no `caption` sentence; emphasis is weight, never size.
- Do keep text at 4.5:1 or more on its fill; the contract measures every pair it draws.
- Do time motion with a duration rung and a contract curve; don't write a literal duration.
- Do take every word a component draws from `words`; a sentence is a prop. A counted word (`earlierLines`, `unshownLines`, `dragged`) is `{ one, other }`, each form spelling `{count}` where the number stands, drawn through `counted(word, count)`. A blank word (`wrongType`, `stepOf`, `chosenOf`, `chosenNounOf`, `countOver`, `missingNoun`, `badLine`, `fewestCharacters`, `mostCharacters`, `leastNumber`, `mostNumber`, `moreThan`, `lessThan`, `giveField`, `pickField`, `checkField`, `savedEndsIn`) spells its named blanks as `{name}` where each value stands, drawn through `filled(word, values)`.
