<script lang="ts">
	interface Props {
		count: number;
		activeIndex: number;
		onSelect?: (index: number) => void;
	}

	let { count, activeIndex, onSelect }: Props = $props();
</script>

{#if count > 1}
	<div class="dots" role="tablist" aria-label="Profile pages">
		{#each Array(count) as _, i (i)}
			<button
				type="button"
				class="dot"
				class:active={i === activeIndex}
				role="tab"
				aria-label="Go to profile {i + 1}"
				aria-selected={i === activeIndex}
				onclick={() => onSelect?.(i)}
			></button>
		{/each}
	</div>
{/if}

<style>
	.dots {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-xs);
		padding: var(--space-xs) 0;
	}

	.dot {
		width: 6px;
		height: 6px;
		border-radius: var(--radius-full);
		background: var(--border-default);
		border: none;
		padding: 0;
		cursor: pointer;
		transition: width var(--transition-fast), background var(--transition-fast);
	}

	.dot.active {
		width: 18px;
		background: var(--accent);
	}

	.dot:hover {
		background: var(--text-muted);
	}

	.dot.active:hover {
		background: var(--accent-hover);
	}
</style>
