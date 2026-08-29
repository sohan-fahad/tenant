/*
 * Scroll-reveal Svelte action for the landing page. Fades/slides a node in once
 * — the first time it enters the viewport — then stops observing. Motion logic
 * lives here so the `.svelte` files stay declarative (and RxJS-free per CLAUDE.md).
 *
 * Honours `prefers-reduced-motion: reduce`: the node is shown immediately with
 * no transition. The paired `.reveal` / `.is-visible` styles live in landing.css.
 */

export interface RevealOptions {
	/** Stagger delay in ms, applied as the transition-delay via a CSS variable. */
	delay?: number;
	/** Intersection ratio that triggers the reveal (0–1). */
	threshold?: number;
}

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
	const setDelay = (opts: RevealOptions) => {
		node.style.setProperty('--reveal-delay', `${opts.delay ?? 0}ms`);
	};

	setDelay(options);

	const reduced =
		typeof window !== 'undefined' &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	if (reduced || typeof IntersectionObserver === 'undefined') {
		node.classList.add('is-visible');
		return {
			update: setDelay,
			destroy() {}
		};
	}

	node.classList.add('reveal');

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					node.classList.add('is-visible');
					observer.disconnect();
					break;
				}
			}
		},
		{ threshold: options.threshold ?? 0.15 }
	);

	observer.observe(node);

	return {
		update: setDelay,
		destroy() {
			observer.disconnect();
		}
	};
}
