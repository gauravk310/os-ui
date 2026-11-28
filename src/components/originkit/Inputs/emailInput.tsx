/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client";

import * as React from "react"
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

export interface EmailInputProps {
    /** The label (and placeholder) while resting. Defaults to "Email". */
    label?: string
    /** Colour behind the field. */
    background?: string
    /** Typeface of the label, the typed text and the warning. */
    font?: React.CSSProperties
    /** Size of the whole field, in % of its designed size. */
    scale?: number
    value?: string
    corner?: number
    width?: number
    /** text: typed text and lifted label. label: resting label and icons. line: outline at rest.
     *  focus: outline and caret while typing. error: bad-email outline, label and warning. */
    colors?: Partial<typeof DEFAULT_COLORS>
    onChange?: (value: string) => void
    style?: React.CSSProperties
    className?: string
    id?: string
    name?: string
    required?: boolean
    disabled?: boolean
    autoFocus?: boolean
    autoComplete?: string
}

const clamp = (v: number, a: number, b: number) => {
    if (typeof v !== "number" || isNaN(v)) return a
    return Math.min(b, Math.max(a, v))
}

const H = 50
/* the lifted label's size, against its resting one */
const S = 0.78
/* the stroke sits half a stroke inside the box so none of it is clipped by the svg's edge */
const IN = 0.75
const STROKE = 1.5
/* half the lifted label rides above the box; this keeps it inside the block */
const HEADROOM = 10
/* the envelope, and the room it takes from the resting label */
const MAIL = 16
const MAIL_GAP = 8
/* room under an email field for its one line of warning */
const MSG = 16
/* something@somewhere.tld: no spaces, one @, no empty parts, a top level of two or more */
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/

const DEFAULT_FONT: React.CSSProperties = { fontFamily: "Inter", fontWeight: 400, fontSize: 14, lineHeight: "1em" }
const SYSTEM_SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'

const DEFAULT_COLORS = { 
    text: "#0f172a", 
    label: "#64748b", 
    line: "#cbd5e1", 
    focus: "#0ea5e9", 
    error: "#ef4444" 
}

const DARK_COLORS = { 
    text: "#f8fafc", 
    label: "#94a3b8", 
    line: "rgba(148, 163, 184, 0.35)", 
    focus: "#38bdf8", 
    error: "#f87171" 
}

export function EmailInput(props: EmailInputProps) {
    const {
        label = "Email", background = "transparent", font, scale = 100, value: initial = "", corner = 12, width,
        colors, onChange, style, className, id: customId, name = "email", required, disabled, autoFocus, autoComplete = "email",
    } = props

    const [isDark, setIsDark] = useState(false)
    useEffect(() => {
        const updateTheme = () => {
            setIsDark(document.documentElement.classList.contains("dark"))
        }
        updateTheme()
        const observer = new MutationObserver(updateTheme)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
        return () => observer.disconnect()
    }, [])

    const baseColors = isDark ? DARK_COLORS : DEFAULT_COLORS
    const k = { ...baseColors, ...colors }
    // Hover tints are mixed from the picked colours, so they follow any palette.
    const c = {
        line: k.line, focus: k.focus, label: k.label, labelUp: k.text, text: k.text, eye: k.label, eyeOn: k.text, err: k.error,
        lineHot: `color-mix(in srgb, ${k.line}, ${k.focus} 25%)`,
        hover: `color-mix(in srgb, ${k.label} 16%, transparent)`,
    }

    const [measuredWidth, setMeasuredWidth] = useState(260)
    const containerRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        if (typeof width === "number" && width > 0) return
        const el = containerRef.current
        if (!el) return
        const update = () => {
            if (el.offsetWidth > 0) {
                setMeasuredWidth(el.offsetWidth)
            }
        }
        update()
        const ro = new ResizeObserver(update)
        ro.observe(el)
        return () => ro.disconnect()
    }, [width])

    const shownLabel = typeof label === "string" && label.length ? label : "Email"
    const f = { ...DEFAULT_FONT, ...(font ?? {}) }
    const fsRaw = typeof f.fontSize === "string" ? parseFloat(f.fontSize) : f.fontSize
    const fs = clamp(typeof fsRaw === "number" && Number.isFinite(fsRaw) ? fsRaw : 14, 10, 24)
    const family = f.fontFamily ? `${f.fontFamily}, ${SYSTEM_SANS}` : SYSTEM_SANS
    const fontKey = `${family}|${f.fontWeight}|${f.fontStyle}|${fs}|${f.letterSpacing}`
    const zoom = clamp(typeof scale === "number" && Number.isFinite(scale) ? scale : 100, 50, 300) / 100
    const activeWidth = typeof width === "number" && width > 0 ? width : measuredWidth
    const W = clamp(activeWidth, 180, 800)
    const r = clamp(typeof corner === "number" ? corner : 12, 0, H / 2)
    const generatedId = useId().replace(/:/g, "")
    const id = customId || `email-inp-${generatedId}`
    const errId = `${id}-err`

    const [focus, setFocus] = useState(false)
    const [value, setValue] = useState(initial)
    const [isAutofilled, setIsAutofilled] = useState(false)
    const inputRef = useRef<HTMLInputElement | null>(null)
    // An address is only judged once it has been left or submitted.
    const [checked, setChecked] = useState(false)

    // The notch is the label's own width, so it is measured.
    const lab = useRef<HTMLLabelElement | null>(null)
    const [lw, setLw] = useState(40)
    useIsomorphicLayoutEffect(() => {
        const el = lab.current
        if (!el) return
        const measure = () => setLw(el.offsetWidth)
        measure()
        const fonts = el.ownerDocument.fonts
        fonts?.addEventListener?.("loadingdone", measure)
        return () => fonts?.removeEventListener?.("loadingdone", measure)
    }, [shownLabel, fontKey])

    useEffect(() => {
        if (initial !== undefined) {
            setValue(initial)
        }
    }, [initial])

    // Detect browser autofill on mount and slight delays
    useEffect(() => {
        const el = inputRef.current
        if (!el) return
        const check = () => {
            if (el.value) {
                setIsAutofilled(true)
                if (el.value !== value) {
                    setValue(el.value)
                    onChange?.(el.value)
                }
            }
        }
        check()
        const t1 = setTimeout(check, 100)
        const t2 = setTimeout(check, 500)
        el.addEventListener("input", check)
        return () => {
            clearTimeout(t1)
            clearTimeout(t2)
            el.removeEventListener("input", check)
        }
    }, [])

    const up = focus || value.length > 0 || isAutofilled
    const bad = checked && value.length > 0 && !EMAIL.test(value.trim())
    // At rest an email label sits after the envelope; lifted, it goes back to the notch.
    const ix = MAIL + MAIL_GAP

    /* Where the label sits, and the gap it leaves: never inside the corner's curve. */
    const lx = Math.max(14, r + 4)
    const ink = bad ? c.err : focus ? c.focus : c.line

    return (
        <div ref={containerRef} className={cn("w-full min-w-0 relative", className)} style={{ width: "100%", minWidth: 0, ...style, background }}>
            <div
                className="lbi w-full"
                data-up={up}
                data-focus={focus}
                data-bad={bad}
                style={{
                    display: "block",
                    width: "100%",
                    padding: `${HEADROOM}px 0 ${bad ? MSG : 0}px`,
                    zoom,
                    fontFamily: family,
                    fontWeight: f.fontWeight,
                    fontStyle: f.fontStyle,
                    letterSpacing: f.letterSpacing,
                    transition: "padding .2s ease",
                }}
            >
                <style>{`
    .lbi-fieldset { transition: border-color .2s ease; }
    .lbi-legend { transition: width .22s cubic-bezier(.3,.7,.3,1); }
    .lbi-label { transition: transform .26s cubic-bezier(.3,.7,.3,1), color .2s ease; }
    .lbi-label span { display: inline-block; white-space: pre; }
    .lbi[data-focus="true"] .lbi-label span { animation: lbi-hop .34s cubic-bezier(.3,.7,.4,1) both; animation-delay: calc(var(--i) * 22ms); }
    @keyframes lbi-hop { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-3px); } }
    .lbi-field { text-overflow: ellipsis; cursor: text; }
    .lbi-field:focus { text-overflow: clip; }
    .lbi-field::placeholder { color: transparent; }
    .lbi[data-focus="false"][data-bad="false"]:hover .lbi-fieldset { border-color: ${c.lineHot} !important; }
    .lbi-err { animation: lbi-err .18s ease both; }
    @keyframes lbi-err { from { opacity: 0; transform: translateY(-3px); } }

    /* Browser autofill styling & detection */
    @keyframes onAutoFillStart { from { opacity: 1; } to { opacity: 1; } }
    @keyframes onAutoFillCancel { from { opacity: 1; } to { opacity: 1; } }

    .lbi-field:-webkit-autofill {
        animation-name: onAutoFillStart;
        -webkit-background-clip: text !important;
        -webkit-text-fill-color: ${c.text} !important;
        caret-color: ${c.focus} !important;
        box-shadow: 0 0 0px 1000px transparent inset !important;
        -webkit-box-shadow: 0 0 0px 1000px transparent inset !important;
        transition: background-color 5000000s ease-in-out 0s;
        background-color: transparent !important;
    }
    .lbi-field:not(:-webkit-autofill) {
        animation-name: onAutoFillCancel;
    }
    .lbi-field:-webkit-autofill:hover,
    .lbi-field:-webkit-autofill:focus,
    .lbi-field:-webkit-autofill:active {
        -webkit-background-clip: text !important;
        -webkit-text-fill-color: ${c.text} !important;
        caret-color: ${c.focus} !important;
        box-shadow: 0 0 0px 1000px transparent inset !important;
        -webkit-box-shadow: 0 0 0px 1000px transparent inset !important;
        transition: background-color 5000000s ease-in-out 0s;
        background-color: transparent !important;
    }

    .lbi:has(.lbi-field:not(:placeholder-shown)) .lbi-label,
    .lbi:has(.lbi-field:-webkit-autofill) .lbi-label {
        transform: translateY(-${H / 2}px) scale(${S}) !important;
        color: ${c.labelUp} !important;
    }
    .lbi:has(.lbi-field:not(:placeholder-shown)) .lbi-legend,
    .lbi:has(.lbi-field:-webkit-autofill) .lbi-legend {
        width: ${lw * S + 10}px !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .lbi-legend, .lbi-label { transition: none; }
      .lbi[data-focus="true"] .lbi-label span, .lbi-err { animation: none; }
    }
    `}</style>
                <div style={{ position: "relative", width: typeof width === "number" && width > 0 ? W : "100%", maxWidth: "100%", height: H, borderRadius: r, margin: "0 auto" }}>
                    <fieldset
                        className="lbi-fieldset"
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            inset: 0,
                            top: -5,
                            margin: 0,
                            padding: `0 ${lx - 5}px`,
                            border: `${STROKE}px solid ${ink}`,
                            borderRadius: r,
                            pointerEvents: "none",
                            zIndex: 2,
                            boxSizing: "border-box",
                        }}
                    >
                        <legend
                            className="lbi-legend"
                            style={{
                                width: up ? lw * S + 10 : 0.01,
                                height: 0,
                                padding: 0,
                                lineHeight: 0,
                                visibility: "hidden",
                            }}
                        />
                    </fieldset>

                    <svg className="lbi-mail" width={MAIL} height={MAIL} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", left: lx, top: (H - MAIL) / 2, color: focus ? c.focus : c.eye, pointerEvents: "none", transition: "color .2s ease", zIndex: 3 }}>
                        <rect width="20" height="16" x="2" y="4" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>

                    <label
                        className="lbi-label"
                        htmlFor={id}
                        ref={lab}
                        style={{
                            position: "absolute",
                            left: lx,
                            top: 0,
                            height: H,
                            display: "flex",
                            alignItems: "center",
                            fontSize: fs,
                            lineHeight: 1,
                            color: bad ? c.err : up ? (focus ? c.focus : c.labelUp) : c.label,
                            transformOrigin: "0 50%",
                            transform: up ? `translateY(${-H / 2}px) scale(${S})` : `translateX(${ix}px)`,
                            pointerEvents: "none",
                            whiteSpace: "nowrap",
                            zIndex: 3,
                        }}
                    >
                        {[...shownLabel].map((ch, i) => (
                            <span key={i} style={{ "--i": i } as React.CSSProperties}>
                                {ch}
                            </span>
                        ))}
                    </label>

                    <input
                        ref={inputRef}
                        id={id}
                        className="lbi-field"
                        type="email"
                        name={name}
                        placeholder=" "
                        autoCorrect="off"
                        autoCapitalize="off"
                        autoComplete={autoComplete}
                        spellCheck={false}
                        value={value}
                        required={required}
                        disabled={disabled}
                        autoFocus={autoFocus}
                        aria-invalid={bad || undefined}
                        aria-describedby={bad ? errId : undefined}
                        onChange={(e) => {
                            const v = e.target.value
                            setValue(v)
                            if (checked && (!v || EMAIL.test(v.trim()))) setChecked(false)
                            onChange?.(v)
                        }}
                        onFocus={() => {
                            setFocus(true)
                        }}
                        onBlur={() => {
                            setFocus(false)
                            if (value) setChecked(true)
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && value) setChecked(true)
                        }}
                        onAnimationStart={(e) => {
                            if (e.animationName === "onAutoFillStart") {
                                setIsAutofilled(true)
                                if (e.currentTarget.value) {
                                    setValue(e.currentTarget.value)
                                    onChange?.(e.currentTarget.value)
                                }
                            } else if (e.animationName === "onAutoFillCancel") {
                                setIsAutofilled(false)
                            }
                        }}
                        inputMode="email"
                        style={
                            {
                                position: "absolute",
                                inset: 0,
                                width: "100%",
                                height: "100%",
                                boxSizing: "border-box",
                                margin: 0,
                                border: 0,
                                outline: "none",
                                background: "transparent",
                                borderRadius: r,
                                paddingLeft: lx + ix,
                                paddingRight: lx,
                                font: "inherit",
                                fontSize: fs,
                                color: c.text,
                                caretColor: c.focus,
                                zIndex: 1,
                            } as React.CSSProperties
                        }
                    />

                    {bad && (
                        <div className="lbi-err" id={errId} style={{ position: "absolute", left: lx, top: H + 3, fontSize: (fs * 12) / 15, lineHeight: "14px", color: c.err, whiteSpace: "nowrap", pointerEvents: "none", zIndex: 3 }}>
                            Enter a valid email
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default EmailInput;
