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
    orientation = "vertical",
    reduced = false,
    disabled = false,
    label = "Pitch",
    onPress,
    onPitch,
    onRelease,
}) {
    // "x" for the horizontal strip in the Pocket Player's sheet, "y" for the
    // plinth's slot on desktop. This is the single most load-bearing line in
    // the file, and not for the geometry: Draggable writes `touch-action`
    // INLINE from `type`, so type "x" gets `pan-y` and the browser keeps
    // vertical gestures. That is what makes the strip stop fighting the
    // sheet's own pull-to-dismiss (D44) rather than having to arbitrate it —
    // a horizontal control is ORTHOGONAL to a vertical sheet. The reverse of
    // the same mechanism (type "y" -> pan-x) is what ships on the plinth
    // today, so this is a known-good pattern here, not a new one.
    const horizontal = orientation === "horizontal";
    const axis = horizontal ? "x" : "y";
    const rootRef = useRef(null);
    const trackRef = useRef(null);
    const handleRef = useRef(null);
    const inputRef = useRef(null);
    const draggableRef = useRef(null);
    // The handle's own spring-back tween. Tracked so a fast re-grab kills an
    // in-flight return instead of fighting it.
    const returnTweenRef = useRef(null);
    const keyIdleTimerRef = useRef(null);
    const readoutRef = useRef(null);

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
    // Direction differs per axis, and both match how the control is read:
    //   vertical    top    = +PITCH_RANGE, bottom = -PITCH_RANGE  (a 1210)
    //   horizontal  left   = -PITCH_RANGE, right  = +PITCH_RANGE  (a number line)
    // One-line flip either way: swap which side of the expression
    // PITCH_RANGE sits on, in BOTH functions.
    const pitchFromPos = useCallback((v) => {
        const d = draggableRef.current;
        if (!d) return 0;
        const [min, max] = horizontal ? [d.minX, d.maxX] : [d.minY, d.maxY];
        const range = max - min;
        if (range <= 0) return 0;
        const t = (v - min) / range; // 0 at the min edge, 1 at the max edge
        const pitch = horizontal
            ? -PITCH_RANGE + t * 2 * PITCH_RANGE
            : PITCH_RANGE - t * 2 * PITCH_RANGE;
        return Math.max(-PITCH_RANGE, Math.min(PITCH_RANGE, pitch));
    }, [horizontal]);

    const posFromPitch = useCallback((pitch) => {
        const d = draggableRef.current;
        if (!d) return 0;
        const [min, max] = horizontal ? [d.minX, d.maxX] : [d.minY, d.maxY];
        const range = max - min;
        const clamped = Math.max(-PITCH_RANGE, Math.min(PITCH_RANGE, pitch));
        const t = horizontal
            ? (clamped + PITCH_RANGE) / (2 * PITCH_RANGE)
            : (PITCH_RANGE - clamped) / (2 * PITCH_RANGE);
        return min + t * range;
    }, [horizontal]);

    // The native <input> is the keyboard/SR layer, not the pointer one (see
    // the JSX below and its own comment) — this just keeps its value honest
    // whenever the POINTER path moves the handle, so a screen reader or a
    // sighted keyboard user tabbing in mid-drag reads the true position.
    // The ONE funnel for "the value changed", whatever moved it — a drag tick,
    // a keypress, or a frame of the spring-back. The readout is written
    // through it as textContent rather than React state for the reason
    // now-playing-meta.jsx already documents: this fires every frame of a
    // drag, and sixty React commits a second would fight the deck's GSAP
    // timeline and the skyline canvas for a main thread Stage 12.1 measured
    // as having nothing spare at 4x throttle.
    const syncInput = useCallback((pitch) => {
        if (inputRef.current) inputRef.current.value = pitch.toFixed(1);
        if (readoutRef.current) {
            // Explicit sign, fixed width: a readout that shifts between
            // "+2.4%" and "2.4%" twitches the layout mid-drag.
            readoutRef.current.textContent = `${pitch >= 0 ? "+" : "\u2212"}${Math.abs(pitch).toFixed(1)}%`;
        }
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
        const startPitch = pitchFromPos(gsap.getProperty(handle, axis));

        // Visual spring. Instant under reduced motion — same convention as
        // the deck's play/pause glyph crossfade (duration collapses to 0
        // rather than the tween being skipped outright) — because
        // direct-manipulation dragging itself is never shortened, only this
        // untriggered afterward-animation is.
        returnTweenRef.current = gsap.to(handle, {
            [axis]: posFromPitch(0),
            duration: reduced ? 0 : PITCH_RETURN_SECONDS,
            ease: PITCH_RETURN_EASE,
            onUpdate: () => syncInput(pitchFromPos(gsap.getProperty(handle, axis))),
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
    }, [reduced, axis, pitchFromPos, posFromPitch, syncInput]);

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
            type: axis,
            bounds: trackRef.current,
            cursor: "grab",
            activeCursor: "grabbing",
            onPress: press,
            onDrag() {
                const pitch = pitchFromPos(this[axis]);
                syncInput(pitch);
                cb.current.onPitch?.(pitch);
            },
            onRelease: release,
        });
        draggableRef.current = d;
        return () => { d.kill(); draggableRef.current = null; };
    }, { scope: rootRef, dependencies: [reduced, axis] });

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
        syncInput(pitch);
        if (handleRef.current) {
            gsap.set(handleRef.current, { [axis]: posFromPitch(pitch) });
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
    }, [release, axis, posFromPitch, syncInput]);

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

    // Class names stay in the `turntable-fader*` family even for the strip,
    // which no longer sits on the turntable. Renaming the family would touch
    // every shipped desktop rule for no behavioural gain; the horizontal case
    // is selected with data-orientation and its own chrome gets `pitch-strip*`
    // names, since those elements only exist there.
    const ticks = [0, 25, 50, 75, 100];
    const track = (
        <div className="turntable-fader-track" ref={trackRef}>
            {ticks.map((at) => (
                <span
                    key={at}
                    className={`turntable-fader-tick${at === 50 ? " turntable-fader-tick-center" : ""}`}
                    style={{ [horizontal ? "left" : "top"]: `${at}%` }}
                    aria-hidden="true"
                />
            ))}
            <div className="turntable-fader-handle" ref={handleRef} aria-hidden="true" />
            {/* pointer-events:none (see SCSS) — GSAP Draggable above owns
                pointer/touch dragging of the visual handle; this exists
                purely for keyboard focus and screen-reader semantics, so a
                pointerdown here must fall through to the handle rather than
                being captured by the input itself. */}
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
    );

    if (!horizontal) {
        return (
            <div className="turntable-fader" ref={rootRef}>
                {track}
            </div>
        );
    }

    return (
        <div
            className="turntable-fader"
            data-orientation="horizontal"
            ref={rootRef}
        >
            {/* Deliberately NO data-sheet-no-pull here, and the first draft of
                this file had one. D44's victim was the VERTICAL fader, which
                does not exist on touch UI any more. Read bottom-sheet.jsx: it
                arms on pointerdown at scroll-top but only commits to a pull
                once dy >= PULL_THRESHOLD, so a horizontal drag leaves it
                "undecided" and the sheet never moves — and a genuinely
                vertical swipe over this strip SHOULD dismiss the sheet, which
                is what anyone expects of a swipe anywhere on a sheet. The
                platter is the one that still needs the opt-out (step 3),
                because scratching is itself a gesture with real dy. */}
            <div className="pitch-strip-head">
                <span className="pitch-strip-label">Pitch</span>
                {/* aria-hidden: the range input already reports this value to
                    assistive tech through its own role and aria-label, and
                    two announcements of one number is worse than one. */}
                <span className="pitch-strip-readout" ref={readoutRef} aria-hidden="true">+0.0%</span>
            </div>
            {track}
            <div className="pitch-strip-scale" aria-hidden="true">
                <span>&minus;{PITCH_RANGE}</span>
                <span>+{PITCH_RANGE}</span>
            </div>
        </div>
    );
}
