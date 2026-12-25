<script lang="ts">
  let { isBreak = false, paused = false, layer = 'both' }: {
    isBreak?: boolean;
    paused?: boolean;
    layer?: 'wash' | 'blob' | 'both';
  } = $props();
</script>

{#if layer === 'wash' || layer === 'both'}
  <div class={isBreak ? 'aura-wash is-break' : 'aura-wash'} aria-hidden="true">
    <div class="wash wash-work"></div>
    <div class="wash wash-break"></div>
  </div>
{/if}

{#if layer === 'blob' || layer === 'both'}
  <svg
    class={paused ? (isBreak ? 'blob is-break is-paused' : 'blob is-paused') : (isBreak ? 'blob is-break' : 'blob')}
    viewBox="0 0 200 200"
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="aura-work-g" cx="50%" cy="50%" r="50%">
        <stop offset="0%" style="stop-color: var(--md-primary-container); stop-opacity: 0.55" />
        <stop offset="100%" style="stop-color: var(--md-tertiary-container); stop-opacity: 0.25" />
      </radialGradient>
      <radialGradient id="aura-break-g" cx="50%" cy="50%" r="50%">
        <stop offset="0%" style="stop-color: var(--md-secondary-container); stop-opacity: 0.55" />
        <stop offset="100%" style="stop-color: var(--md-primary-container); stop-opacity: 0.30" />
      </radialGradient>
    </defs>
    <path
      class="blob-path blob-work"
      fill="url(#aura-work-g)"
      d="M100 18 C114 18 121 31 134 35 C147 39 161 33 170 43 C179 53 174 68 179 81 C184 94 192 106 187 120 C182 134 167 139 160 151 C153 163 151 178 138 183 C125 188 113 177 100 177 C87 177 75 188 62 183 C49 178 47 163 40 151 C33 139 18 134 13 120 C8 106 16 94 21 81 C26 68 21 53 30 43 C39 33 53 39 66 35 C79 31 86 18 100 18 Z"
    />
    <path
      class="blob-path blob-break"
      fill="url(#aura-break-g)"
      d="M100 22 C118 22 128 36 144 46 C160 56 178 66 178 86 C178 106 168 122 158 138 C148 154 138 176 118 178 C98 180 82 168 64 158 C46 148 24 138 22 118 C20 98 32 82 42 64 C52 46 82 22 100 22 Z"
    />
  </svg>
{/if}

<style>
  .aura-wash {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
  }
  .wash {
    position: absolute;
    inset: 0;
    transition: opacity 420ms ease;
  }
  .wash-work {
    opacity: 1;
    background: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--md-primary-container) 45%, transparent), transparent 62%);
  }
  .wash-break {
    opacity: 0;
    background: radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--md-secondary-container) 45%, transparent), transparent 62%);
  }
  .is-break .wash-work { opacity: 0; }
  .is-break .wash-break { opacity: 1; }

  .blob {
    inline-size: 84%;
    block-size: 84%;
    place-self: center;
    pointer-events: none;
    transform-origin: 50% 50%;
    transform: rotate(18deg);
    animation: aura-spin 45s linear infinite;
  }
  .blob.is-paused { animation-play-state: paused; }
  .blob-path { transition: opacity 420ms ease; }
  .blob-work { opacity: 1; }
  .blob-break { opacity: 0; }
  .blob.is-break .blob-work { opacity: 0; }
  .blob.is-break .blob-break { opacity: 1; }

  @keyframes aura-spin {
    from { transform: rotate(18deg); }
    to { transform: rotate(378deg); }
  }
  :global([data-calm-motion='true']) .blob { animation: none; }
  :global([data-calm-motion='true']) .wash,
  :global([data-calm-motion='true']) .blob-path { transition: none; }
  @media (prefers-reduced-motion: reduce) {
    .blob { animation: none; }
    .wash, .blob-path { transition: none; }
  }
</style>
