<script lang="ts">
  import { playSound } from '../lib/audio'
  import { calls } from '../lib/synth'

  let { asleep = false }: { asleep?: boolean } = $props()
  let hops = $state(0)

  function poke() {
    if (asleep) return
    hops++
    playSound(calls.pig)
  }
</script>

<!-- 主角：坐在玩具盒里的小猪，点一下会跳起来哼哼 -->
<button class="piggy" onpointerdown={poke} aria-label="小猪" tabindex={asleep ? -1 : 0}>
  <svg viewBox="0 -16 300 296">
    <path d="M40 150H260L252 128H48Z" fill="#c9553f" />
    {#key hops}
      <g transform="translate(0 -22)"><g class={['pig', { asleep, hop: hops > 0 }]}>
        <path d="M88 62Q72 14 98 16Q124 20 134 44Z" fill="#f08ba6" />
        <path d="M212 62Q228 14 202 16Q176 20 166 44Z" fill="#f08ba6" />
        <path d="M92 130H208L222 220H78Z" fill="#ff9fb5" />
        <ellipse cx="150" cy="102" rx="80" ry="70" fill="#ffb3c4" />
        <circle cx="94" cy="120" r="13" fill="#ff93ac" />
        <circle cx="206" cy="120" r="13" fill="#ff93ac" />
        {#if asleep}
          <path
            d="M104 88q12 10 24 0M172 88q12 10 24 0"
            fill="none"
            stroke="#3b2b33"
            stroke-width="6"
            stroke-linecap="round"
          />
        {:else}
          <g class="eyes">
            <g fill="#3b2b33"><circle cx="116" cy="86" r="9" /><circle cx="184" cy="86" r="9" /></g>
            <g fill="#fff"><circle cx="119" cy="83" r="3" /><circle cx="187" cy="83" r="3" /></g>
          </g>
        {/if}
        <ellipse cx="150" cy="114" rx="30" ry="22" fill="#f58ea8" />
        <ellipse cx="139" cy="114" rx="6" ry="9" fill="#b54f6d" />
        <ellipse cx="161" cy="114" rx="6" ry="9" fill="#b54f6d" />
        <path d="M134 145q16 13 32 0" fill="none" stroke="#b54f6d" stroke-width="6" stroke-linecap="round" />
      </g></g>
    {/key}
    <path d="M40 150H260L248 262Q247 272 237 272H63Q53 272 52 262Z" fill="#ef7355" />
    <path d="M36 146H264V170H36Z" fill="#f98f6b" />
    <g fill="#ffb3c4"><ellipse cx="92" cy="156" rx="19" ry="15" /><ellipse cx="208" cy="156" rx="19" ry="15" /></g>
    <path
      d="m150 192 9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3Z"
      fill="#ffd95e"
      stroke="#ffd95e"
      stroke-width="6"
      stroke-linejoin="round"
    />
  </svg>
</button>

<style>
  .piggy,
  svg {
    display: block;
    width: 100%;
  }

  svg {
    overflow: visible;
  }

  .pig.hop {
    animation: hop 0.55s ease-out;
  }

  .pig.asleep {
    transform: translateY(12px);
    animation: breathe 2.4s ease-in-out infinite alternate;
  }

  .eyes {
    transform-origin: 150px 86px;
    animation: blink 4.5s infinite;
  }

  @keyframes hop {
    40% {
      transform: translateY(-34px);
    }
  }

  @keyframes breathe {
    to {
      transform: translateY(5px);
    }
  }

  @keyframes blink {
    0%,
    94%,
    100% {
      transform: scaleY(1);
    }
    97% {
      transform: scaleY(0.1);
    }
  }
</style>
