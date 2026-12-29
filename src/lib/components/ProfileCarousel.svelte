<script lang="ts">
	import type { RouteInfo } from '../../routes/+page.server';
	import type { Snippet } from 'svelte';

	interface Props {
		routes: RouteInfo[];
		activeProfileId: string | null;
		onActiveChange?: (profileId: string) => void;
		card: Snippet<[RouteInfo]>;
	}

	let { routes, activeProfileId, onActiveChange, card }: Props = $props();

	let containerEl = $state<HTMLDivElement | undefined>();
	let mounted = $state(false);
	let scrollDebounce: ReturnType<typeof setTimeout> | null = null;

	$effect(() => {
		if (!containerEl || !activeProfileId) return;
		const slide = containerEl.querySelector<HTMLElement>(
			`[data-profile-id="${CSS.escape(activeProfileId)}"]`
		);
		if (!slide) return;

		const cRect = containerEl.getBoundingClientRect();
		const sRect = slide.getBoundingClientRect();
		const cCenter = cRect.left + cRect.width / 2;
		const sCenter = sRect.left + sRect.width / 2;
		if (Math.abs(cCenter - sCenter) < 2) return;

		slide.scrollIntoView({
			behavior: mounted ? 'smooth' : 'instant',
			inline: 'center',
			block: 'nearest'
		});
	});

	$effect(() => {
		if (!containerEl) return;
		mounted = true;

		const reportCentered = () => {
			if (!containerEl) return;
			const cRect = containerEl.getBoundingClientRect();
			const cCenter = cRect.left + cRect.width / 2;
			const slides = containerEl.querySelectorAll<HTMLElement>('[data-profile-id]');
			let bestId: string | null = null;
			let bestDist = Infinity;
			slides.forEach((slide) => {
				const sRect = slide.getBoundingClientRect();
				const sCenter = sRect.left + sRect.width / 2;
				const dist = Math.abs(cCenter - sCenter);
				if (dist < bestDist) {
					bestDist = dist;
					bestId = slide.dataset.profileId ?? null;
				}
			});
			if (bestId && bestId !== activeProfileId) onActiveChange?.(bestId);
		};

		const onScrollEnd = () => reportCentered();
		const onScroll = () => {
			if (scrollDebounce) clearTimeout(scrollDebounce);
			scrollDebounce = setTimeout(reportCentered, 120);
		};

		const supportsScrollEnd = 'onscrollend' in containerEl;
		if (supportsScrollEnd) {
			containerEl.addEventListener('scrollend', onScrollEnd);
		} else {
			containerEl.addEventListener('scroll', onScroll, { passive: true });
		}

		return () => {
			if (!containerEl) return;
			if (supportsScrollEnd) containerEl.removeEventListener('scrollend', onScrollEnd);
			else containerEl.removeEventListener('scroll', onScroll);
			if (scrollDebounce) clearTimeout(scrollDebounce);
		};
	});
</script>

<div class="carousel" bind:this={containerEl}>
	{#each routes as route (route.profileId)}
		<div class="slide" data-profile-id={route.profileId}>
			{@render card(route)}
		</div>
	{/each}
</div>

<style>
	.carousel {
		display: flex;
		gap: var(--space-sm);
		overflow-x: auto;
		overflow-y: visible;
		scroll-snap-type: x mandatory;
		scroll-behavior: smooth;
		scrollbar-width: none;
		padding-inline: var(--space-lg);
		scroll-padding-inline: var(--space-lg);
		margin-inline: calc(-1 * var(--space-lg));
		padding-block: 4px;
		touch-action: pan-x pan-y;
	}

	.carousel::-webkit-scrollbar {
		display: none;
	}

	.slide {
		flex: 0 0 100%;
		scroll-snap-align: center;
		min-width: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.carousel {
			scroll-behavior: auto;
		}
	}
</style>
