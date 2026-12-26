<script lang="ts">
  import { formatDuration } from '../../lib/domain/text/duration';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { buildHeroDetails } from './hero-details';
  import type { TodayOccurrence } from './today-selectors';

  let { rows, subjects, loggedMinutes = 0 }: {
    rows: readonly TodayOccurrence[];
    subjects: readonly { id: string; name: string }[];
    loggedMinutes?: number;
  } = $props();

  const details = $derived(buildHeroDetails(rows, subjects));
</script>

<div class="hero-details" id="hero-details-region">
  <div class="detail-grid">
    <div class="detail-tile">
      <span class="detail-label">برآورد انجام‌شده</span>
      <strong class="tabular-time">{formatDuration(details.doneMinutes)}</strong>
    </div>
    <div class="detail-tile">
      <span class="detail-label">برآورد باقی‌مانده</span>
      <strong class="tabular-time">{formatDuration(details.remainingMinutes)}</strong>
    </div>
    <div class="detail-tile wide">
      <span class="detail-label">تمرکز ثبت‌شده</span>
      <strong class="tabular-time">{formatDuration(loggedMinutes)}</strong>
    </div>
    {#if details.p1Count > 0}
      <div class="detail-tile wide">
        <span class="detail-label">ضروری‌ها ({toPersianDigits(details.p1DoneCount)} / {toPersianDigits(details.p1Count)})</span>
        <strong class="tabular-time">
          {formatDuration(details.p1DoneMinutes)} انجام · {formatDuration(details.p1RemainingMinutes)} مانده
        </strong>
      </div>
    {/if}
  </div>

  {#if details.groups.length > 0}
    <div class="group-section">
      <h4>گروه‌ها</h4>
      <ul class="group-list">
        {#each details.groups as g (g.id)}
          <li class="group-row">
            <span class="group-name"><bdi>{g.name}</bdi></span>
            <span class="group-vals tabular-time">
              {formatDuration(g.doneMinutes)} / {formatDuration(g.totalMinutes)}
            </span>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

<style>
  .hero-details {
    display: grid;
    gap: 10px;
    padding-block-start: 10px;
    border-block-start: 1px solid color-mix(in srgb, var(--md-on-primary-container) 14%, transparent);
    animation: details-fade 160ms ease;
  }
  .detail-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .detail-tile {
    display: grid;
    gap: 2px;
    padding: 10px 12px;
    border-radius: var(--radius-chip);
    background: color-mix(in srgb, var(--md-surface) 38%, transparent);
  }
  .detail-tile.wide { grid-column: 1 / -1; }
  .detail-label { font: var(--type-label-s); opacity: 0.78; }
  .detail-tile strong { font: var(--type-label-l); font-weight: 700; }
  .group-section { display: grid; gap: 6px; }
  .group-section h4 { margin: 0; font: var(--type-label-m); opacity: 0.8; }
  .group-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
  .group-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--md-surface) 28%, transparent);
    font: var(--type-body-s);
  }
  .group-name { font-weight: 600; overflow-wrap: anywhere; }
  .group-vals { opacity: 0.85; flex: none; }
  @keyframes details-fade {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
  }
  :global([data-calm-motion='true']) .hero-details { animation: none; }
</style>
