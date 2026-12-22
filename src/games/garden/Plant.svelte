<script lang="ts">
  import { foods, type FoodId } from '../../art/foods'

  /** 一块地：空坑、种子、小芽、长大、结果、收走 */
  let { food, stage }: { food: FoodId | null; stage: number } = $props()
</script>

<svg viewBox="0 0 200 240" aria-hidden="true">
  <ellipse cx="100" cy="212" rx="96" ry="26" fill={stage >= 2 ? '#7a4c30' : '#9a6a46'} />
  <ellipse cx="100" cy="204" rx="78" ry="17" fill={stage >= 2 ? '#8a5a3a' : '#b07f58'} />
  {#if stage === 0}
    <ellipse cx="100" cy="203" rx="30" ry="9" fill="#5f3b25" />
  {:else if stage === 1}
    <g class="drop" fill="#f3d9a4" stroke="#c99f5a" stroke-width="3">
      <ellipse cx="84" cy="203" rx="9" ry="6" /><ellipse cx="102" cy="207" rx="9" ry="6" /><ellipse cx="118" cy="201" rx="9" ry="6" />
    </g>
  {:else if stage === 2}
    <g class="grow">
      <path d="M100 206V164" stroke="#5cb856" stroke-width="9" stroke-linecap="round" />
      <path d="M100 170Q66 170 62 140Q96 138 100 170ZM100 170Q134 170 138 140Q104 138 100 170Z" fill="#6fcf62" />
    </g>
  {:else}
    {#key stage >= 4}
      <g class="grow">
        <path d="M100 206V112" stroke="#46a344" stroke-width="11" stroke-linecap="round" />
        <path d="M100 200Q30 196 16 142Q84 140 100 200ZM100 200Q170 196 184 142Q116 140 100 200Z" fill="#5cb856" />
        <path d="M100 160Q48 150 44 100Q96 104 100 160ZM100 160Q152 150 156 100Q104 104 100 160Z" fill="#6fcf62" />
        {#if stage === 3}
          <g fill="#fff"><circle cx="100" cy="76" r="15" /><circle cx="80" cy="92" r="15" /><circle cx="120" cy="92" r="15" /><circle cx="88" cy="112" r="15" /><circle cx="112" cy="112" r="15" /></g>
          <circle cx="100" cy="96" r="13" fill="#ffd84a" />
        {/if}
      </g>
    {/key}
    {#if stage === 4 && food}
      <image class="ripe" href={foods[food].image} x="30" y="4" width="140" height="140" />
    {/if}
  {/if}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    overflow: visible;
  }

  .grow {
    transform-origin: 100px 206px;
    animation: grow 0.7s cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  .drop {
    animation: drop 0.35s ease-in;
  }

  .ripe {
    transform-origin: 100px 120px;
    animation:
      grow 0.7s cubic-bezier(0.3, 1.6, 0.5, 1),
      sway 1.1s 0.7s ease-in-out infinite alternate;
  }

  @keyframes grow {
    from {
      transform: scale(0.2);
    }
  }

  @keyframes drop {
    from {
      transform: translateY(-120px);
    }
  }

  @keyframes sway {
    from {
      transform: rotate(-4deg);
    }
    to {
      transform: rotate(4deg) scale(1.05);
    }
  }
</style>
