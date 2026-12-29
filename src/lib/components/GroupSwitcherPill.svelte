<script lang="ts">
	interface Props {
		label: string;
		hasMultiple: boolean;
		onClick?: () => void;
	}

	let { label, hasMultiple, onClick }: Props = $props();
</script>

{#if hasMultiple}
	<button type="button" class="pill" onclick={onClick}>
		<span class="pill-label">{label}</span>
		<span class="pill-chevron" aria-hidden="true">▾</span>
	</button>
{:else}
	<span class="pill pill-static">{label}</span>
{/if}

<style>
	.pill {
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-md);
		background: var(--bg-card);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-full);
		color: var(--text-primary);
		cursor: pointer;
		transition: background var(--transition-fast);
	}

	.pill:hover {
		background: var(--bg-elevated);
	}

	.pill-static {
		background: transparent;
		border: none;
		cursor: default;
		padding: var(--space-xs) 0;
	}

	.pill-static:hover {
		background: transparent;
	}

	.pill-chevron {
		color: var(--text-muted);
		font-size: var(--text-xs);
	}

	.pill-label {
		max-width: 240px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
