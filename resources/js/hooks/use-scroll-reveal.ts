import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight scroll-reveal using IntersectionObserver.
 *
 * Purpose (R-19): guides attention as the visitor scrolls down
 * a long editorial landing page. Each section enters once and
 * stays, so the motion is a reading cue, not decoration.
 *
 * Respects prefers-reduced-motion (R-39): when the user opts
 * out, elements appear instantly with no transform.
 */
export function useScrollReveal<T extends HTMLElement = HTMLElement>(
    /** Fraction of the element that must be visible before triggering. */
    threshold = 0.15,
) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const prefersReduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        if (prefersReduced) {
            el.style.opacity = '1';
            el.style.transform = 'none';
            return;
        }

        // Start hidden
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        el.style.transition =
            'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    el.style.opacity = '1';
                    el.style.transform = 'translateY(0)';
                    observer.unobserve(el);
                }
            },
            { threshold },
        );

        observer.observe(el);

        return () => observer.disconnect();
    }, [threshold]);

    return ref;
}

/**
 * Stagger-reveal for a group of children.
 *
 * Purpose (R-19): when a grid or row enters the viewport,
 * staggering its items left-to-right provides an intuitive
 * reading cadence rather than an abrupt full-screen pop.
 */
export function useStaggerReveal<T extends HTMLElement = HTMLElement>(
    /** Optional max count of children to stagger; defaults to all children. */
    count?: number,
    /** Base delay increment per child in ms. */
    delayStep = 90,
    threshold = 0.1,
    dependencies: unknown[] = [],
) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const container = ref.current;
        if (!container) return;

        const prefersReduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        const children = Array.from(container.children) as HTMLElement[];
        const targetChildren =
            count !== undefined ? children.slice(0, count) : children;

        if (prefersReduced) {
            for (const child of targetChildren) {
                child.style.opacity = '1';
                child.style.transform = 'none';
            }
            return;
        }

        for (const [index, child] of targetChildren.entries()) {
            child.style.opacity = '0';
            child.style.transform = 'translateY(18px)';
            child.style.transition = `opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${index * delayStep}ms, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${index * delayStep}ms`;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    for (const child of targetChildren) {
                        child.style.opacity = '1';
                        child.style.transform = 'translateY(0)';
                    }
                    observer.unobserve(container);
                }
            },
            { threshold },
        );

        observer.observe(container);

        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [count, delayStep, threshold, ...dependencies]);

    return ref;
}

/**
 * Tracks if window scroll position exceeds a given pixel threshold.
 *
 * Purpose: reveals back-to-top buttons or elevated navigation
 * cleanly and conditionally, avoiding visual clutter in the hero fold.
 */
export function useScrollThreshold(threshold = 400): boolean {
    const [passed, setPassed] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            const isPassed = window.scrollY > threshold;
            setPassed((prev) => (prev !== isPassed ? isPassed : prev));
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [threshold]);

    return passed;
}

function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Drives a reading-progress bar: writes `scaleX(0..1)` straight to the
 * element on scroll (rAF-throttled), so the page never re-renders.
 */
export function useScrollProgress<T extends HTMLElement = HTMLElement>() {
    const ref = useRef<T>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        let frame = 0;
        const update = () => {
            frame = 0;
            const max =
                document.documentElement.scrollHeight - window.innerHeight;
            const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
            el.style.transform = `scaleX(${progress})`;
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    return ref;
}

/**
 * Scrollspy: returns the id of the last section whose top has passed
 * the upper part of the viewport, or null above the first one.
 * Recomputed on scroll (rAF-throttled), so jumps in either direction
 * always land on the right section.
 */
export function useActiveSection(ids: string[]): string | null {
    const [active, setActive] = useState<string | null>(null);
    const key = ids.join('|');

    useEffect(() => {
        const sections = key
            .split('|')
            .map((id) => document.getElementById(id))
            .filter((el): el is HTMLElement => !!el)
            .sort((a, b) =>
                a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
                    ? -1
                    : 1,
            );
        if (sections.length === 0) return;

        let frame = 0;
        const update = () => {
            frame = 0;
            const line = window.innerHeight * 0.4;
            let current: string | null = null;
            for (const section of sections) {
                if (section.getBoundingClientRect().top <= line) {
                    current = section.id;
                }
            }
            const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 4;
            if (atBottom)
                current = sections[sections.length - 1]?.id ?? current;
            setActive((prev) => (prev === current ? prev : current));
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, [key]);

    return active;
}

/**
 * Subtle parallax for a hero: moves the element by `speed × scrollY`
 * while the hero is on screen. Off for reduced-motion users.
 */
export function useParallax<T extends HTMLElement = HTMLElement>(
    speed = 0.3,
    fade = false,
) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el || prefersReducedMotion()) return;

        let frame = 0;
        const update = () => {
            frame = 0;
            const y = window.scrollY;
            const limit = window.innerHeight * 1.2;
            if (y > limit) return;
            el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
            if (fade) {
                el.style.opacity = String(
                    Math.max(0, 1 - y / (window.innerHeight * 0.85)),
                );
            }
        };
        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, [speed, fade]);

    return ref;
}
