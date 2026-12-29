import type { Action } from 'svelte/action';

export interface SwipeOptions {
	onLeft?: () => void;
	onRight?: () => void;
	threshold?: number;
}

/**
 * Horizontal swipe action. Pointer-event based with a 10px direction-lock so
 * pure vertical drags pass through (preserving page scroll and the layout-level
 * pull-to-refresh). Sets `touch-action: pan-y` on the host so the browser still
 * handles vertical scrolling natively.
 */
export const horizontalSwipe: Action<HTMLElement, SwipeOptions> = (node, opts = {}) => {
	let options = opts;
	const LOCK = 10;

	let startX = 0;
	let startY = 0;
	let tracking = false;
	let lock: 'h' | 'v' | null = null;

	function onPointerDown(e: PointerEvent) {
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		startX = e.clientX;
		startY = e.clientY;
		tracking = true;
		lock = null;
	}

	function onPointerMove(e: PointerEvent) {
		if (!tracking) return;
		const dx = e.clientX - startX;
		const dy = e.clientY - startY;
		if (lock === null && Math.hypot(dx, dy) > LOCK) {
			lock = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
		}
		if (lock === 'h' && e.cancelable) e.preventDefault();
	}

	function onPointerUp(e: PointerEvent) {
		if (!tracking) return;
		const dx = e.clientX - startX;
		const threshold = options.threshold ?? 50;
		if (lock === 'h' && Math.abs(dx) >= threshold) {
			if (dx < 0) options.onLeft?.();
			else options.onRight?.();
		}
		tracking = false;
		lock = null;
	}

	function onPointerCancel() {
		tracking = false;
		lock = null;
	}

	node.style.touchAction = 'pan-y';
	node.addEventListener('pointerdown', onPointerDown);
	node.addEventListener('pointermove', onPointerMove, { passive: false });
	node.addEventListener('pointerup', onPointerUp);
	node.addEventListener('pointercancel', onPointerCancel);
	node.addEventListener('pointerleave', onPointerCancel);

	return {
		update(next: SwipeOptions) {
			options = next;
		},
		destroy() {
			node.removeEventListener('pointerdown', onPointerDown);
			node.removeEventListener('pointermove', onPointerMove);
			node.removeEventListener('pointerup', onPointerUp);
			node.removeEventListener('pointercancel', onPointerCancel);
			node.removeEventListener('pointerleave', onPointerCancel);
		}
	};
};
