<script lang="ts">
  import { onMount } from 'svelte'
  import { LEVELS } from '../lib/levels.svelte'

  /** 一关结束时的庆祝，各个游戏通用 */
  let {
    friends,
    onpoke,
    level,
    onfinish,
    onplay,
    onexit,
  }: {
    /** 站出来跳舞的动物、食物等 */
    friends: readonly { name: string; image: string }[]
    /** 点了第几个 */
    onpoke: (index: number) => void
    /** 下面几个和游戏收到的一样，原样传进来 */
    level: number
    onfinish: () => void
    onplay: (level: number) => void
    onexit: () => void
  } = $props()

  onMount(() => onfinish())

  const colors = ['#ff8fb1', '#ffc24d', '#7ddc7a', '#6cb8ff', '#b79bff']
  const confetti = Array.from({ length: 40 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 2.5,
    time: 2.6 + Math.random() * 2,
    color: colors[i % colors.length],
  }))
</script>

<div class="party">
  <div class="confetti" aria-hidden="true">
    {#each confetti as c}
      <i style="left:{c.left}%;background:{c.color};animation-delay:{c.delay}s;animation-duration:{c.time}s"></i>
    {/each}
  </div>

  <div class="friends">
    {#each friends as { name, image }, i (name)}
      <button aria-label={name} style="animation-delay:{i * 0.09}s" onclick={() => onpoke(i)}>
        <img src={image} alt="" draggable="false" />
      </button>
    {/each}
  </div>

  <!-- 晚一点才出现，免得孩子还在连续点的时候误触 -->
  <div class="next">
    <button class="round again" onclick={() => onplay(level)} aria-label="再玩一次">
      <svg viewBox="0 0 48 48"><path d="M37 16A16 16 0 1 0 40 27M38 7v10H28" /></svg>
    </button>
    {#if level < LEVELS - 1}
      <button class="round forward" onclick={() => onplay(level + 1)} aria-label="下一关">
        <svg viewBox="0 0 48 48"><path d="M8 24h31M26 11l13 13-13 13" /></svg>
      </button>
    {/if}
    <button class="round" onclick={onexit} aria-label="回首页">
      <svg viewBox="0 0 48 48"><path d="M7 24 24 9l17 15M12 21v18h24V21" /></svg>
    </button>
  </div>
</div>

<style>
  .party {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5vmin;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
    background: #fff6dcf2;
    animation: show 0.4s;
  }

  .friends {
    --size: min(21vw, 24vh, 170px);
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 2vmin;
    max-width: calc(var(--size) * 4 + 6vmin + 1px);
  }

  .friends button {
    width: var(--size);
    animation: dance 0.9s ease-in-out infinite alternate;
  }

  .friends button:active img {
    transform: scale(1.2);
  }

  img {
    display: block;
    width: 100%;
    transition: transform 0.15s;
  }

  .next {
    display: flex;
    gap: 5vmin;
    animation: rise 0.6s 2s cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .round {
    width: clamp(84px, 17vmin, 130px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: #ff9d5c;
    box-shadow: 0 7px 0 #d9742f;
  }

  .round.again {
    background: #6cb8ff;
    box-shadow: 0 7px 0 #3f8ad6;
  }

  .round.forward {
    background: #58bd55;
    box-shadow: 0 7px 0 #3c943a;
    animation: beckon 0.9s 3s ease-in-out infinite;
  }

  .round:active {
    transform: translateY(5px);
    box-shadow: none;
  }

  .round svg {
    width: 58%;
    fill: none;
    stroke: #fff;
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .confetti {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  i {
    position: absolute;
    top: -20px;
    width: 12px;
    height: 18px;
    border-radius: 3px;
    animation: fall linear infinite;
  }

  @keyframes show {
    from {
      opacity: 0;
    }
  }

  @keyframes rise {
    from {
      transform: translateY(60vh);
      visibility: hidden;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.1;
    }
  }

  @keyframes dance {
    from {
      transform: translateY(5%) rotate(-7deg);
    }
    to {
      transform: translateY(-7%) rotate(7deg);
    }
  }

  @keyframes fall {
    to {
      transform: translateY(110vh) rotate(700deg);
    }
  }
</style>
