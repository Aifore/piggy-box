<script lang="ts">
  import { onMount } from 'svelte'
  import { levelName, LEVELS } from '../lib/levels.svelte'

  /** 一关结束时的庆祝，各个游戏通用 */
  let {
    friends,
    onpoke,
    level,
    levels = LEVELS,
    onfinish,
    onplay,
  }: {
    /** 站出来跳舞的动物、食物等 */
    friends: readonly { name: string; image: string }[]
    /** 点了第几个 */
    onpoke: (index: number) => void
    /** 下面几个和游戏收到的一样，原样传进来 */
    level: number
    /** 这个游戏一共几关，和 game.ts 里的一样 */
    levels?: number
    onfinish: () => void
    onplay: (level: number) => void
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

  <!-- 晚一点才出现，免得孩子还在连续点的时候误触。第一关没有上一关，最后一关没有下一关，空着位置 -->
  <div class="turn">
    <button class={['round', { none: level === 0 }]} onclick={() => onplay(level - 1)} aria-label="上一关">
      <svg viewBox="0 0 48 48"><path d="M40 24H9M22 11 9 24l13 13" /></svg>
    </button>
    <button class="star" onclick={() => onplay(level)} aria-label="{levelName(level)}，再玩一次">
      <svg viewBox="0 0 100 100">
        <path d="M50 8 63 36 94 40 71 61 77 92 50 77 23 92 29 61 6 40 37 36Z" />
        <text x="50" y="68">{level + 1}</text>
      </svg>
    </button>
    <button class={['round forward', { none: level === levels - 1 }]} onclick={() => onplay(level + 1)} aria-label="下一关">
      <svg viewBox="0 0 48 48"><path d="M8 24h31M26 11l13 13-13 13" /></svg>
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

  .turn {
    display: flex;
    align-items: center;
    gap: 5vmin;
    animation: rise 0.6s 2s cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .round {
    width: clamp(84px, 17vmin, 130px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: #6cb8ff;
    box-shadow: 0 7px 0 #3f8ad6;
  }

  .round.none {
    visibility: hidden;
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

  .star {
    width: clamp(92px, 19vmin, 146px);
  }

  .star:active {
    transform: scale(0.93);
  }

  .star svg {
    display: block;
  }

  .star path {
    fill: #ffd033;
    stroke: #fff;
    stroke-width: 9;
    stroke-linejoin: round;
    paint-order: stroke fill;
  }

  .star text {
    fill: var(--ink);
    font-size: 36px;
    font-weight: 800;
    text-anchor: middle;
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
