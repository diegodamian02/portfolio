/* eslint-disable react/prop-types */
// File-level rather than per-line: six props are destructured in one
// signature, and the repo has no prop-types dependency to validate against
// (lint baseline is 7 errors / 2 warnings, all of this family). Same
// treatment as now-playing-meta.jsx.
import { useCallback, useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, Draggable } from "../lib/gsap.js";

// Pitch fader — the control only. Extracted from turntable.jsx in Stage 12.5
// step 1 with no behaviour change, ahead of rendering a second, horizontal
// instance inside the Pocket Player's sheet (step 2).
//
// THE SPLIT, and it is the whole point of the file: this component owns the
// GESTURE and the GEOMETRY — the Draggable, the y <-> percent mapping, the
// handle's spring back to centre, the native range input, and the keyboard
// path. It owns no opinion whatsoever about what a pitch change MEANS. It
// does not know the deck's state, does not touch the audio engine, and does
// not import turntable-audio. It reports a percentage and lets its parent
// decide whether that should make a sound.
//
// That is why `reduced` arrives as a prop rather than being read here: the
// visual spring collapses to 0s under reduced motion, which is this
// component's business, but the parent needs the same flag for its own audio
// settle and there must be exactly one answer in play.
//
// Percent units throughout, matching the labels a DJ reads. The caller
// converts to a rate at the point of use (1 + pitch / 100).

export const PITCH_RANGE = 8;

// Exported because the spring is split across two files and the halves MUST
// match: this component tweens the handle home over PITCH_RETURN_SECONDS,
// and the parent settles the platter and the audio over the same window. If
// they disagree the rate lands on true before the handle arrives, which is
// exactly the bug instrumentation caught in Phase 9 (B50's neighbourhood).
export const PITCH_RETURN_SECONDS = 0.4;
export const PITCH_RETURN_EASE = "power2.out";

const PITCH_KEY_IDLE_MS = 500; // idle gap after a keypress before it self-centers

export default function PitchFader({
    reduced = false,
    disabled = false,
    label = "Pitch",
    onPress,
    onPitch,
    onRelease,
}) {
    const rootRef = useRef(null);
    const trackRef = useRef(null);
    const handleRef = useRef(null);
    const inputRef = useRef(null);
    const draggableRef = useRef(null);
    // The handle's own spring-back tween. Tracked so a fast re-grab kills an
    // in-flight return instead of fighting it.
    const returnTweenRef = useRef(null);
    const keyIdleTimerRef = useRef(null);

    // Handlers held in refs, read at call time.
    //
    // The Draggable below is created with dependencies: [reduced] and must
    // stay that way — rebuilding it mid-gesture would drop the press. In
    // turntable.jsx these closures were all ultimately useCallback([reduced])
    // too, so identity only ever changed in step with that list and nothing
    // could go stale. Across a prop boundary that guarantee is gone: the next
    // call site (the sheet's horizontal strip) may well pass an inline arrow.
    // Reading through a ref makes the component correct for any caller rather
    // than only for a careful one. No behaviour change today.
    const cb = useRef({ onPress, onPitch, onRelease });
    cb.current = { onPress, onPitch, onRelease };

    // y (the handle's own GSAP-tracked transform property, px, 0 at rest) <->
    // percent pitch. Reads minY/maxY off the Draggable instance itself rather
    // than assuming the track is perfectly symmetric above/below the resting
    // handle — it should be, but the geometry isn't asserted anywhere, and
    // this is correct either way.
    //
    // Direction assumption: top of track = +PITCH_RANGE, bottom =
    // -PITCH_RANGE. One-line flip if that's backwards — swap which side of
    // the subtraction PITCH_RANGE sits on in both functions below.
    const pitchFromY = useCallback((y) => {
        const d = draggableRef.current;
        if (!d) return 0;
        const range = d.maxY - d.minY;
        if (range <= 0) return 0;
        const t = (y - d.minY) / range; // 0 at top, 1 at bottom
        return Math.max(-PITCH_RANGE, Math.min(PITCH_RANGE, PITCH_RANGE - t * 2 * PITCH_RANGE));
    }, []);

    const yFromPitch = useCallback((pitch) => {
        const d = draggableRef.current;
        if (!d) return 0;
        const range = d.maxY - d.minY;
        const clamped = Math.max(-PITCH_RANGE, Math.min(PITCH_RANGE, pitch));
        const t = (PITCH_RANGE - clamped) / (2 * PITCH_RANGE);
        return d.minY + t * range;
    }, []);

    // The native <input> is the keyboard/SR layer, not the pointer one (see
    // the JSX below and its own comment) — this just keeps its value honest
    // whenever the POINTER path moves the handle, so a screen reader or a
    // sighted keyboard user tabbing in mid-drag reads the true position.
    const syncInput = useCallback((pitch) => {
        if (inputRef.current) inputRef.current.value = pitch.toFixed(1);
    }, []);

    // The spring. Always moves the handle back to centre, in every deck
    // state — then hands the release pitch to the parent, which decides
    // whether anything needs to be heard. The parent reads its own live deck
    // state at that moment; a transport press mid-drag has already changed it
    // by the time the finger or key lifts.
    const release = useCallback(() => {
        returnTweenRef.current?.kill();
        returnTweenRef.current = null;

        const handle = handleRef.current;
        if (!handle) return;
        const startPitch = pitchFromY(gsap.getProperty(handle, "y"));

        // Visual spring. Instant under reduced motion — same convention as
        // the deck's play/pause glyph crossfade (duration collapses to 0
        // rather than the tween being skipped outright) — because
        // direct-manipulation dragging itself is never shortened, only this
        // untriggered afterward-animation is.
        returnTweenRef.current = gsap.to(handle, {
            y: yFromPitch(0),
            duration: reduced ? 0 : PITCH_RETURN_SECONDS,
            ease: PITCH_RETURN_EASE,
            onUpdate: () => syncInput(pitchFromY(gsap.getProperty(handle, "y"))),
            onComplete: () => {
                // NOT update(true, true): Draggable's own `sticky` resync
                // (that's what the second `true` means) only runs while
                // self.isPressed — and the press ended well before this
                // 400ms tween even started, so that branch is always a
                // no-op here. With applyBounds true (the first `true`) and
                // no resync, update() instead calls applyBounds(), which
                // re-renders Draggable's own (stale, last-drag) x/y back
                // onto the handle — confirmed by instrumentation: the
                // handle visibly glided to centre, then SNAPPED back to
                // its pre-release dragged position the instant this fired.
                // update(false, false) is the actual resync: it skips
                // applyBounds and runs syncXY(true) instead, which reads
                // the CURRENT rendered position (this tween's real
                // endpoint) into Draggable's bookkeeping.
                draggableRef.current?.update(false, false);
                returnTweenRef.current = null;
            },
        });

        cb.current.onRelease?.(startPitch);
    }, [reduced, pitchFromY, yFromPitch, syncInput]);

    // Shared by Draggable's onPress and the input's onKeyDown — "interaction
    // starts" either way. Kills any in-flight return so a fresh grab or
    // keypress doesn't fight a tween still animating back to centre.
    const press = useCallback(() => {
        returnTweenRef.current?.kill();
        returnTweenRef.current = null;
        if (keyIdleTimerRef.current) {
            clearTimeout(keyIdleTimerRef.current);
            keyIdleTimerRef.current = null;
        }
        cb.current.onPress?.();
    }, []);

    // GSAP Draggable owns pointer/touch dragging of the visual handle. The
    // native range input (JSX below) is deliberately pointer-events:none —
    // it exists for keyboard/SR semantics only, not as a second pointer
    // target competing with Draggable for the same gesture. dependencies:
    // [reduced] so the spring's own duration can't be captured stale if the
    // OS-level setting flips mid-session; everything else the handlers touch
    // is read through a ref.
    useGSAP(() => {
        if (!handleRef.current || !trackRef.current) return;
        const [d] = Draggable.create(handleRef.current, {
            type: "y",
            bounds: trackRef.current,
            cursor: "grab",
            activeCursor: "grabbing",
            onPress: press,
            onDrag() {
                const pitch = pitchFromY(this.y);
                syncInput(pitch);
                cb.current.onPitch?.(pitch);
            },
            onRelease: release,
        });
        draggableRef.current = d;
        return () => { d.kill(); draggableRef.current = null; };
    }, { scope: rootRef, dependencies: [reduced] });

    // Keyboard path through the native input. Self-centering applies to
    // keyboard as well as pointer — a control that only self-centers for a
    // mouse would be a stranger inconsistency than one that centers for
    // both. "Release" for a key has no native event, so it's inferred: it
    // fires PITCH_KEY_IDLE_MS after the last change (so holding or repeating
    // an arrow key doesn't fight its own spring-back), and immediately on
    // blur (tabbing away mid-adjustment).
    const handleChange = useCallback((e) => {
        const pitch = Number(e.target.value);
        // Discrete step-per-keypress, not a continuous drag — move the
        // decorative handle to match immediately rather than tweening it.
        if (handleRef.current) {
            gsap.set(handleRef.current, { y: yFromPitch(pitch) });
            // See the matching comment in release's onComplete — this is the
            // same not-currently-pressed resync, needed here because a
            // keyboard nudge moves the handle via gsap.set() rather than
            // through Draggable's own drag mechanism.
            draggableRef.current?.update(false, false);
        }
        cb.current.onPitch?.(pitch);

        if (keyIdleTimerRef.current) clearTimeout(keyIdleTimerRef.current);
        keyIdleTimerRef.current = setTimeout(() => {
            keyIdleTimerRef.current = null;
            release();
        }, PITCH_KEY_IDLE_MS);
    }, [release, yFromPitch]);

    const handleBlur = useCallback(() => {
        if (keyIdleTimerRef.current) {
            clearTimeout(keyIdleTimerRef.current);
            keyIdleTimerRef.current = null;
        }
        release();
    }, [release]);

    // Only the debounce timer needs its own cleanup on unmount — the
    // Draggable instance and its tweens are handled by the useGSAP above and
    // by killing on the next press/keydown.
    useEffect(() => {
        return () => {
            if (keyIdleTimerRef.current) clearTimeout(keyIdleTimerRef.current);
        };
    }, []);

    // Class names are unchanged from when this markup lived in turntable.jsx,
    // so main.scss is untouched by the extraction. The horizontal variant in
    // step 2 adds its own modifier rather than renaming these.
    return (
        <div className="turntable-fader" ref={rootRef}>
            <div className="turntable-fader-track" ref={trackRef}>
                <span className="turntable-fader-tick" style={{ top: "0%" }} aria-hidden="true" />
                <span className="turntable-fader-tick" style={{ top: "25%" }} aria-hidden="true" />
                <span className="turntable-fader-tick turntable-fader-tick-center" style={{ top: "50%" }} aria-hidden="true" />
                <span className="turntable-fader-tick" style={{ top: "75%" }} aria-hidden="true" />
                <span className="turntable-fader-tick" style={{ top: "100%" }} aria-hidden="true" />
                <div className="turntable-fader-handle" ref={handleRef} aria-hidden="true" />
                {/* pointer-events:none (see SCSS) — GSAP Draggable above owns
                    pointer/touch dragging of the visual handle; this exists
                    purely for keyboard focus and screen-reader semantics, so
                    a pointerdown here must fall through to the handle rather
                    than being captured by the input itself. */}
                <input
                    ref={inputRef}
                    type="range"
                    className="turntable-fader-input"
                    min={-PITCH_RANGE}
                    max={PITCH_RANGE}
                    step={0.1}
                    defaultValue={0}
                    disabled={disabled}
                    aria-label={label}
                    onKeyDown={press}
                    onChange={handleChange}
                    onBlur={handleBlur}
                />
            </div>
        </div>
    );
}
