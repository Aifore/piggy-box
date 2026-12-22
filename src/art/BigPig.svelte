<script lang="ts">
  import type { Snippet } from 'svelte'

  export type Mood = 'idle' | 'open' | 'chew' | 'no' | 'yay'

  let {
    mood,
    belly = 0,
    look = { x: 0, y: 0 },
    mouth = $bindable(),
    clothes,
    headwear,
  }: {
    mood: Mood
    /** 0 到 1，吃得越多肚子越圆 */
    belly?: number
    /** 眼睛往哪边看，-1 到 1 */
    look?: { x: number; y: number }
    mouth?: SVGGElement
    /** 穿在身上、被头挡住一点的东西 */
    clothes?: Snippet
    /** 戴在头上的东西 */
    headwear?: Snippet
  } = $props()
</script>

<svg viewBox="0 0 300 330" class={mood} aria-hidden="true">
  <ellipse cx="150" cy="314" rx="112" ry="12" fill="#4a344022" />
  <g class="whole">
    <g class="body" style="transform: scale({1 + belly * 0.28}, {1 + belly * 0.1})">
      <ellipse cx="150" cy="240" rx="80" ry="72" fill="#ff9fb5" />
      <ellipse cx="150" cy="252" rx="52" ry="50" fill="#ffd3dd" />
    </g>
    <g fill="#f08ba6"><ellipse cx="104" cy="306" rx="28" ry="15" /><ellipse cx="196" cy="306" rx="28" ry="15" /></g>
    <g class="arms" fill="#ffb3c4"><ellipse cx="78" cy="222" rx="17" ry="30" transform="rotate(32 78 222)" /><ellipse cx="222" cy="222" rx="17" ry="30" transform="rotate(-32 222 222)" /></g>
    {@render clothes?.()}
    <g class="head">
      <path d="M88 66Q72 16 98 18Q124 22 134 48Z" fill="#f08ba6" />
      <path d="M212 66Q228 16 202 18Q176 22 166 48Z" fill="#f08ba6" />
      <ellipse cx="150" cy="116" rx="92" ry="80" fill="#ffb3c4" />
      <g class="cheeks" fill="#ff93ac"><circle cx="82" cy="136" r="15" /><circle cx="218" cy="136" r="15" /></g>
      {#if mood === 'yay' || mood === 'chew'}
        <path d="M100 92q12-13 24 0M176 92q12-13 24 0" fill="none" stroke="#3b2b33" stroke-width="7" stroke-linecap="round" />
      {:else}
        <g class="eyes" style="transform: translate({look.x * 7}px, {look.y * 7}px)">
          <g fill="#3b2b33"><circle cx="112" cy="90" r="11" /><circle cx="188" cy="90" r="11" /></g>
          <g fill="#fff"><circle cx="116" cy="86" r="4" /><circle cx="192" cy="86" r="4" /></g>
        </g>
      {/if}
      <ellipse cx="150" cy="116" rx="32" ry="22" fill="#f58ea8" />
      <ellipse cx="138" cy="116" rx="6" ry="9" fill="#b54f6d" />
      <ellipse cx="162" cy="116" rx="6" ry="9" fill="#b54f6d" />
      <g class="mouth" bind:this={mouth}>
        {#if mood === 'open' || mood === 'yay'}
          <ellipse cx="150" cy="162" rx="32" ry="22" fill="#8c2f4a" />
          <path d="M126 172Q150 152 174 172Q150 194 126 172Z" fill="#ff7f93" />
        {:else if mood === 'chew'}
          <ellipse cx="150" cy="160" rx="16" ry="9" fill="#8c2f4a" />
        {:else}
          <path d="M132 156q18 14 36 0" fill="none" stroke="#b54f6d" stroke-width="7" stroke-linecap="round" />
        {/if}
      </g>
      {@render headwear?.()}
    </g>
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .whole {
    transform-origin: 150px 314px;
  }

  .body {
    transform-origin: 150px 306px;
    transition: transform 0.5s cubic-bezier(0.3, 1.8, 0.5, 1);
  }

  .eyes {
    transition: transform 0.15s;
  }

  .head,
  .mouth {
    transform-origin: 150px 160px;
  }

  .cheeks {
    transform-origin: 150px 136px;
  }

  .chew .mouth {
    animation: munch 0.24s ease-in-out infinite alternate;
  }

  .chew .cheeks {
    animation: puff 0.24s ease-in-out infinite alternate;
  }

  .no .head {
    animation: shake 0.7s ease-in-out;
  }

  .yay .whole {
    animation: jump 0.55s ease-in-out 3;
  }

  @keyframes munch {
    to {
      transform: scale(1.5, 0.35);
    }
  }

  @keyframes puff {
    to {
      transform: scale(1.09);
    }
  }

  @keyframes shake {
    20%,
    60% {
      transform: translateX(-12px) rotate(-5deg);
    }
    40%,
    80% {
      transform: translateX(12px) rotate(5deg);
    }
  }

  @keyframes jump {
    20% {
      transform: scale(1.06, 0.92);
    }
    55% {
      transform: translateY(-26px) scale(0.97, 1.04);
    }
  }
</style>
