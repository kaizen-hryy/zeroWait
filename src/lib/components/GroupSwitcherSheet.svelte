<script lang="ts">
	import type { ProfileGroup, Profile } from '$lib/types';
	import type { Attachment } from 'svelte/attachments';

	interface Props {
		open: boolean;
		groups: ProfileGroup[];
		ungroupedProfiles: Profile[];
		activeView: string;
		onSelect?: (view: string) => void;
		onClose?: () => void;
	}

	let { open, groups, ungroupedProfiles, activeView, onSelect, onClose }: Props = $props();

	const syncOpenState: Attachment<HTMLDialogElement> = (dialog) => {
		$effect(() => {
			if (open && !dialog.open) {
				dialog.showModal();
			} else if (!open && dialog.open) {
				dialog.close();
			}
		});
	};

	function handleNativeClose() {
		if (open) onClose?.();
	}

	function handleDialogClick(event: MouseEvent) {
		if (event.target instanceof HTMLDialogElement) onClose?.();
	}

	function pick(view: string) {
		onSelect?.(view);
		onClose?.();
	}
</script>

<dialog
	{@attach syncOpenState}
	class="sheet"
	onclose={handleNativeClose}
	onclick={handleDialogClick}
>
	<div class="content">
		<div class="handle" aria-hidden="true"></div>
		<div class="header">
			<h2 class="title">Switch view</h2>
			<button type="button" class="close" aria-label="Close" onclick={() => onClose?.()}>×</button>
		</div>

		<div class="body">
			{#if groups.length > 0}
				<div class="section-label">Groups</div>
				<div class="list">
					{#each groups as group (group.id)}
						{@const view = `group:${group.id}`}
						{@const isActive = activeView === view}
						<button
							type="button"
							class="item"
							class:item-active={isActive}
							onclick={() => pick(view)}
						>
							<div class="item-text">
								<span class="item-label">{group.name}</span>
								<span class="item-sub">
									{group.profiles.length} route{group.profiles.length !== 1 ? 's' : ''}
								</span>
							</div>
							{#if isActive}<span class="item-check" aria-hidden="true">✓</span>{/if}
						</button>
					{/each}
				</div>
			{/if}

			{#if ungroupedProfiles.length > 0}
				<div class="section-label">Standalone profiles</div>
				<div class="list">
					{#each ungroupedProfiles as profile (profile.id)}
						{@const view = `profile:${profile.id}`}
						{@const isActive = activeView === view}
						<button
							type="button"
							class="item"
							class:item-active={isActive}
							onclick={() => pick(view)}
						>
							<div class="item-text">
								<span class="item-label">{profile.name}</span>
							</div>
							{#if isActive}<span class="item-check" aria-hidden="true">✓</span>{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</dialog>

<style>
	.sheet {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		margin: 0 auto;
		max-width: 420px;
		width: 100%;
		max-height: 70vh;
		padding: 0;
		border: none;
		background: transparent;
		overflow: visible;
	}

	.sheet::backdrop {
		background: rgba(0, 0, 0, 0.5);
	}

	.sheet[open] .content {
		transform: translateY(0);
	}

	.content {
		background: var(--bg-card);
		border-top-left-radius: var(--radius-xl);
		border-top-right-radius: var(--radius-xl);
		padding: var(--space-lg);
		max-height: 70vh;
		overflow-y: auto;
		transform: translateY(100%);
		transition: transform 0.25s cubic-bezier(0.2, 0, 0, 1);
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}

	.handle {
		width: 40px;
		height: 4px;
		border-radius: var(--radius-full);
		background: var(--border-default);
		margin: 0 auto var(--space-sm);
	}

	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-md);
	}

	.title {
		font-size: var(--text-lg);
		font-weight: var(--weight-semibold);
		color: var(--text-primary);
		margin: 0;
	}

	.close {
		font-size: var(--text-2xl);
		line-height: 1;
		color: var(--text-secondary);
		padding: var(--space-xs) var(--space-sm);
		border-radius: var(--radius-md);
		transition: background var(--transition-fast), color var(--transition-fast);
	}

	.close:hover,
	.close:focus-visible {
		background: var(--bg-elevated);
		color: var(--text-primary);
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}

	.section-label {
		font-size: var(--text-xs);
		color: var(--text-muted);
		text-transform: uppercase;
		letter-spacing: 0.1em;
		font-weight: var(--weight-semibold);
		margin-top: var(--space-md);
	}

	.section-label:first-child {
		margin-top: 0;
	}

	.list {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.item {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--space-md);
		border-radius: var(--radius-md);
		background: var(--bg-elevated);
		border: 1px solid transparent;
		color: var(--text-primary);
		cursor: pointer;
		text-align: left;
		transition: background var(--transition-fast), border-color var(--transition-fast);
	}

	.item:hover {
		background: var(--bg-primary);
	}

	.item-active {
		border-color: var(--accent);
	}

	.item-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.item-label {
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
	}

	.item-sub {
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	.item-check {
		color: var(--accent);
		font-size: var(--text-lg);
		font-weight: var(--weight-bold);
	}
</style>
