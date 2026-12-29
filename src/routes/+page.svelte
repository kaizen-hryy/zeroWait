<script lang="ts">
	import HeroCard from '$lib/components/HeroCard.svelte';
	import StopArrivalsWidget from '$lib/components/StopArrivalsWidget.svelte';
	import JourneyRibbon from '$lib/components/JourneyRibbon.svelte';
	import JourneySheet from '$lib/components/JourneySheet.svelte';
	import ProfileCarousel from '$lib/components/ProfileCarousel.svelte';
	import CarouselDots from '$lib/components/CarouselDots.svelte';
	import GroupSwitcherPill from '$lib/components/GroupSwitcherPill.svelte';
	import GroupSwitcherSheet from '$lib/components/GroupSwitcherSheet.svelte';
	import { computeTimelineEntries, timeStrToSec } from '$lib/utils/timeline';
	import { onMount } from 'svelte';
	import type { ActiveTrip, ActiveTripStep, Departure } from '$lib/types';
	import type { StepInfo, RouteInfo } from './+page.server';
	import { setActiveTrip, getActiveTrip } from '$lib/stores/active-trip';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';

	let { data } = $props();
	let hasActiveTrip = $state(false);
	let showOnboarding = $state(false);

	onMount(() => {
		hasActiveTrip = getActiveTrip() !== null;
		if (!localStorage.getItem('onboarding_completed') && data.rankedRoutes.length === 0 && !data.needsImport) {
			showOnboarding = true;
		}
	});

	function dismissOnboarding() {
		localStorage.setItem('onboarding_completed', 'true');
		showOnboarding = false;
	}

	let now = $state(new Date());
	$effect(() => {
		const interval = setInterval(() => { now = new Date(); }, 1000);
		return () => clearInterval(interval);
	});

	let refreshTimer: ReturnType<typeof setTimeout> | null = null;
	let isVisible = $state(true);

	onMount(() => {
		const onVisibility = () => { isVisible = document.visibilityState === 'visible'; };
		document.addEventListener('visibilitychange', onVisibility);
		return () => document.removeEventListener('visibilitychange', onVisibility);
	});

	$effect(() => {
		if (refreshTimer) clearTimeout(refreshTimer);
		if (!isVisible) return;

		const nowSec = getCurrentTimeSeconds();
		let nextRefreshMs = 30_000;

		if (data.stopWidgets?.length) {
			for (const w of data.stopWidgets) {
				for (const dep of w.arrivals) {
					const depSec = timeStrToSec(dep.departureTime);
					const msUntilExpiry = (depSec - nowSec) * 1000;
					if (msUntilExpiry > 0 && msUntilExpiry < nextRefreshMs) {
						nextRefreshMs = msUntilExpiry + 1000;
					}
				}
			}
		}

		nextRefreshMs = Math.max(1000, Math.min(nextRefreshMs, 30_000));

		refreshTimer = setTimeout(async () => {
			if (document.visibilityState === 'visible') {
				await invalidateAll();
			}
		}, nextRefreshMs);

		return () => {
			if (refreshTimer) clearTimeout(refreshTimer);
		};
	});

	let wasHidden = $state(false);
	$effect(() => {
		if (isVisible && wasHidden) {
			invalidateAll();
			wasHidden = false;
		}
		if (!isVisible) {
			wasHidden = true;
		}
	});

	function getCurrentTimeSeconds(): number {
		const tz = data.timezone ?? 'Asia/Kuala_Lumpur';
		const formatter = new Intl.DateTimeFormat('en-GB', {
			timeZone: tz,
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		});
		const timeStr = formatter.format(now);
		const [h, m, s] = timeStr.split(':').map(Number);
		return h * 3600 + m * 60 + s;
	}

	function minutesUntilTime(time: string | null): number | null {
		if (!time) return null;
		const [h, m, s] = time.split(':').map(Number);
		const targetSeconds = h * 3600 + m * 60 + (s || 0);
		const currentSeconds = getCurrentTimeSeconds();
		return Math.floor((targetSeconds - currentSeconds) / 60);
	}

	let currentTimeSeconds = $derived(getCurrentTimeSeconds());

	let dataAge = $derived.by(() => {
		if (!data.lastRefreshed) return '';
		const ageSec = Math.floor((now.getTime() - data.lastRefreshed) / 1000);
		if (ageSec < 5) return 'just now';
		if (ageSec < 60) return `${ageSec}s ago`;
		return `${Math.floor(ageSec / 60)}m ago`;
	});

	async function triggerImport() {
		importing = true;
		try {
			const res = await fetch('/api/gtfs/import', { method: 'POST' });
			const result = await res.json();
			if (result.success) {
				window.location.reload();
			} else {
				importError = result.error;
			}
		} catch (e) {
			importError = String(e);
		}
		importing = false;
	}

	let importing = $state(false);
	let importError = $state<string | null>(null);

	// Local override for the active profile, used to update state instantly on swipe
	// without firing a SvelteKit navigation (which would re-trigger the View Transitions
	// fade in +layout.svelte and feel like a reload). The URL is kept in sync via
	// history.replaceState. Reset whenever the loaded route set changes.
	let localActiveId = $state<string | null>(null);
	let lastRouteSetKey = $state<string>('');

	$effect(() => {
		const key = data.rankedRoutes.map((r) => r.profileId).join(',');
		if (key !== lastRouteSetKey) {
			lastRouteSetKey = key;
			localActiveId = null;
		}
	});

	let activeProfileId = $derived(
		localActiveId
			?? page.url.searchParams.get('p')
			?? data.rankedRoutes[0]?.profileId
			?? null
	);

	let activeRoute = $derived(
		data.rankedRoutes.find((r) => r.profileId === activeProfileId)
			?? data.rankedRoutes[0]
			?? null
	);

	let activeDeparture = $derived.by(() => {
		if (!activeRoute) return null;
		return activeRoute.departures.find((d) => timeStrToSec(d.departureTime) > currentTimeSeconds) ?? null;
	});

	let activeIndex = $derived(
		Math.max(0, data.rankedRoutes.findIndex((r) => r.profileId === activeProfileId))
	);

	let viewLabel = $derived(
		data.activeGroupName ?? activeRoute?.profileName ?? 'zeroWait'
	);

	let hasMultipleViews = $derived(
		(data.groups?.length ?? 0) + (data.ungroupedProfiles?.length ?? 0) > 1
	);

	let sheetOpen = $state(false);
	let groupSheetOpen = $state(false);

	function buildTripSteps(dep: Departure, stepInfos: StepInfo[]): ActiveTripStep[] {
		return computeTimelineEntries(stepInfos, dep).map((e) => ({
			timeSec: e.timeSec,
			time: e.time,
			label: e.label,
			type: e.type,
			stopCode: e.stopCode,
			stopName: e.stopName,
			routeColor: e.routeColor,
			routeLabel: e.routeLabel,
			durationMin: e.durationMin
		}));
	}

	function startTripFor(route: RouteInfo | null, dep: Departure | null) {
		if (!dep || !route) return;

		const tripSteps = buildTripSteps(dep, route.steps);
		const lastStep = tripSteps[tripSteps.length - 1];

		const trip: ActiveTrip = {
			profileId: route.profileId,
			profileName: route.profileName,
			startedAt: Date.now(),
			steps: tripSteps,
			estimatedArrivalSec: lastStep.timeSec,
			timezone: data.timezone
		};

		setActiveTrip(trip);
		goto('/trip');
	}

	function setActiveView(value: string) {
		goto(`/?view=${encodeURIComponent(value)}`, { invalidateAll: true });
	}

	function selectProfile(profileId: string) {
		localActiveId = profileId;
		if (typeof window === 'undefined') return;
		const url = new URL(window.location.href);
		url.searchParams.set('p', profileId);
		history.replaceState(history.state, '', url.toString());
	}

	function selectIndex(idx: number) {
		const target = data.rankedRoutes[idx];
		if (target) selectProfile(target.profileId);
	}

	function cardDeparture(route: RouteInfo): Departure | null {
		return route.departures.find((d) => timeStrToSec(d.departureTime) > currentTimeSeconds) ?? null;
	}

	function cardWidget(route: RouteInfo) {
		return data.stopWidgets.find((w) => w.profileId === route.profileId) ?? null;
	}
</script>

{#if data.needsImport}
	<div class="empty-state">
		<h2>No schedule data</h2>
		<p>Import GTFS data to get started.</p>
		<button class="btn btn-primary" onclick={triggerImport} disabled={importing}>
			{#if importing}<span class="spinner"></span> Importing{:else}Import GTFS Data{/if}
		</button>
		{#if importError}
			<p class="error">{importError}</p>
		{/if}
	</div>
{:else if data.rankedRoutes.length === 0 && data.groups.length === 0}
	{#if showOnboarding}
		<div class="onboarding">
			<h2>Welcome to zeroWait</h2>
			<div class="onboarding-steps">
				<div class="onboarding-step">
					<span class="onboarding-num">1</span>
					<div>
						<strong>Create a profile</strong>
						<p>Define your commute: walk to the station, take a bus or train, walk to your destination.</p>
					</div>
				</div>
				<div class="onboarding-step">
					<span class="onboarding-num">2</span>
					<div>
						<strong>See your countdown</strong>
						<p>The dashboard shows exactly when to leave so you arrive just in time — zero waiting.</p>
					</div>
				</div>
				<div class="onboarding-step">
					<span class="onboarding-num">3</span>
					<div>
						<strong>Track your trip</strong>
						<p>Start a trip and follow along with a live timeline showing where you are in your journey.</p>
					</div>
				</div>
			</div>
			<a href="/profiles/new" class="btn btn-primary">Create Your First Profile</a>
			<button class="btn btn-ghost onboarding-dismiss" onclick={dismissOnboarding}>I'll explore first</button>
		</div>
	{:else}
		<div class="empty-state">
			<h2>No profiles yet</h2>
			<p>Create a commute profile to see your dashboard.</p>
			<a href="/profiles/new" class="btn btn-primary">Create Profile</a>
		</div>
	{/if}
{:else}
	{#if hasActiveTrip}
		<a href="/trip" class="trip-pill" aria-label="Trip in progress">
			<span class="trip-pill-dot"></span>
			<span class="trip-pill-text">Trip in progress</span>
		</a>
	{/if}

	<div class="dashboard">
		<header class="top-row">
			<GroupSwitcherPill
				label={viewLabel}
				hasMultiple={hasMultipleViews}
				onClick={() => (groupSheetOpen = true)}
			/>
			<CarouselDots
				count={data.rankedRoutes.length}
				activeIndex={activeIndex}
				onSelect={selectIndex}
			/>
		</header>

		{#if data.rankedRoutes.length > 0}
			<ProfileCarousel
				routes={data.rankedRoutes}
				{activeProfileId}
				onActiveChange={selectProfile}
			>
				{#snippet card(route)}
					{@const cdep = cardDeparture(route)}
					{@const cwidget = cardWidget(route)}
					<div class="card-stack">
						{#if cdep}
							<HeroCard
								compact
								profileName={route.profileName}
								routeLabel={route.routeLabel}
								routeColor={route.routeColor}
								stopCode={route.stopCode}
								stopName={route.stopName}
								departure={cdep}
								minutesUntilLeave={minutesUntilTime(cdep.leaveByTime)}
								currentTimeSec={currentTimeSeconds}
							/>

							{#if cwidget}
								<StopArrivalsWidget
									compact
									maxRows={3}
									profileName={cwidget.profileName}
									stopCode={cwidget.stopCode}
									stopName={cwidget.stopName}
									routeLabel={cwidget.routeLabel}
									routeColor={cwidget.routeColor}
									headsign={cwidget.headsign}
									arrivals={cwidget.arrivals}
									currentTimeSec={currentTimeSeconds}
								/>
							{/if}

							<JourneyRibbon
								steps={route.steps}
								selectedDeparture={cdep}
								onExpand={() => (sheetOpen = true)}
							/>
						{:else}
							<div class="card-empty">No departures available right now.</div>
						{/if}
					</div>
				{/snippet}
			</ProfileCarousel>

			<button
				type="button"
				class="start-trip-btn-slim"
				onclick={() => startTripFor(activeRoute, activeDeparture)}
				disabled={!activeDeparture}
			>
				Start this trip ›
			</button>

			{#if dataAge}
				<div class="data-freshness">Updated {dataAge}</div>
			{/if}
		{:else}
			<div class="empty-state">
				<p>No departures available right now.</p>
			</div>
		{/if}
	</div>

	<JourneySheet
		open={sheetOpen}
		steps={activeRoute?.steps ?? []}
		selectedDeparture={activeDeparture}
		onClose={() => (sheetOpen = false)}
	/>

	<GroupSwitcherSheet
		open={groupSheetOpen}
		groups={data.groups}
		ungroupedProfiles={data.ungroupedProfiles}
		activeView={data.activeView}
		onSelect={setActiveView}
		onClose={() => (groupSheetOpen = false)}
	/>
{/if}

<style>
	.trip-pill {
		position: fixed;
		top: 60px;
		right: var(--space-md);
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		background: var(--status-safe-bg);
		border: 1px solid var(--status-safe);
		border-radius: var(--radius-full);
		padding: 4px var(--space-md);
		font-size: var(--text-xs);
		font-weight: var(--weight-semibold);
		color: var(--status-safe);
		text-decoration: none;
		z-index: 20;
	}

	@media (min-width: 460px) {
		.trip-pill {
			right: calc(50vw - 210px + var(--space-md));
		}
	}

	.trip-pill-dot {
		width: 6px;
		height: 6px;
		border-radius: var(--radius-full);
		background: var(--status-safe);
		animation: pulse 1.5s ease-in-out infinite;
	}

	@keyframes pulse {
		0%, 100% { opacity: 1; }
		50% { opacity: 0.3; }
	}

	.dashboard {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}

	.top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-md);
		min-height: 32px;
	}

	.card-stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}

	.card-empty {
		text-align: center;
		padding: var(--space-2xl) var(--space-lg);
		background: var(--bg-card);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-lg);
		color: var(--text-secondary);
	}

	.start-trip-btn-slim {
		align-self: stretch;
		margin: 0;
		padding: var(--space-sm) var(--space-md);
		background: var(--accent);
		color: #fff;
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		border-radius: var(--radius-md);
		transition: background var(--transition-fast);
	}

	.start-trip-btn-slim:hover { background: var(--accent-hover); }
	.start-trip-btn-slim:disabled { opacity: 0.5; cursor: not-allowed; }

	.data-freshness {
		text-align: center;
		font-size: 10px;
		color: var(--text-muted);
		margin-top: var(--space-xs);
	}

	.empty-state {
		text-align: center;
		padding: var(--space-3xl) var(--space-lg);
	}

	.empty-state h2 {
		font-size: var(--text-2xl);
		font-weight: var(--weight-bold);
		margin-bottom: var(--space-sm);
	}

	.empty-state p {
		color: var(--text-secondary);
		margin-bottom: var(--space-xl);
	}

	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		border: none;
		border-radius: var(--radius-md);
		padding: var(--space-md) var(--space-xl);
		cursor: pointer;
		transition: all var(--transition-fast);
		text-decoration: none;
	}

	.btn-primary {
		background: var(--accent);
		color: #fff;
	}

	.btn-primary:hover { background: var(--accent-hover); }
	.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

	.error {
		color: var(--status-urgent);
		font-size: var(--text-sm);
		margin-top: var(--space-md);
	}

	.onboarding {
		text-align: center;
		padding: var(--space-xl) 0;
	}

	.onboarding h2 {
		font-size: var(--text-2xl);
		font-weight: var(--weight-bold);
		margin-bottom: var(--space-xl);
	}

	.onboarding-steps {
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
		text-align: left;
		margin-bottom: var(--space-2xl);
	}

	.onboarding-step {
		display: flex;
		gap: var(--space-md);
		align-items: flex-start;
		background: var(--bg-card);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-md);
		padding: var(--space-lg);
	}

	.onboarding-step strong {
		display: block;
		margin-bottom: var(--space-xs);
	}

	.onboarding-step p {
		font-size: var(--text-sm);
		color: var(--text-secondary);
		margin: 0;
	}

	.onboarding-num {
		width: 28px;
		height: 28px;
		border-radius: var(--radius-full);
		background: var(--accent);
		color: #fff;
		font-size: var(--text-sm);
		font-weight: var(--weight-bold);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.onboarding-dismiss {
		display: block;
		margin: var(--space-md) auto 0;
		font-size: var(--text-xs);
	}
</style>
