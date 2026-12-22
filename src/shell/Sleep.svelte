<script lang="ts">
  import { onMount } from 'svelte'
  import { speak } from '../lib/audio'
  import { session } from '../lib/session.svelte'
  import HoldButton from './HoldButton.svelte'
  import Piggy from './Piggy.svelte'

  onMount(() => speak('小猪困啦，要睡觉了。我们也休息一下吧！', 0.3))
</script>

<div class="night" role="dialog" aria-label="小猪睡觉了，休息一下">
  <div class="moon"></div>
  <div class="zzz" aria-hidden="true"><span>Z</span><span>z</span><span>z</span></div>
  <div class="piggy"><Piggy asleep /></div>
  <div class="parent">
    <HoldButton seconds={2} label="家长长按唤醒小猪" onhold={() => session.wake()}>家长长按唤醒</HoldButton>
  </div>
</div>

<style>
  .night {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: grid;
    place-items: center;
    background: linear-gradient(#27325e, #56609a);
    animation: dusk 1.5s;
    touch-action: none;
  }

  .moon {
    position: absolute;
    top: 9%;
    right: 12%;
    width: 20vmin;
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow: -4vmin 3vmin 0 0 #ffe9a6;
  }

  .piggy {
    width: min(58vmin, 380px);
  }

  .zzz {
    position: absolute;
    left: calc(50% + 16vmin);
    top: calc(50% - 32vmin);
    font-weight: 800;
    font-size: 9vmin;
    color: #ffffffcc;
  }

  .zzz span {
    display: inline-block;
    animation: float 2.4s ease-in-out infinite alternate;
  }

  .zzz span:nth-child(2) {
    font-size: 0.8em;
    animation-delay: 0.4s;
  }

  .zzz span:nth-child(3) {
    animation-delay: 0.8s;
    font-size: 0.7em;
  }

  .parent {
    position: absolute;
    right: calc(var(--safe-right) + 14px);
    bottom: calc(var(--safe-bottom) + 14px);
  }

  @keyframes dusk {
    from {
      opacity: 0;
    }
  }

  @keyframes float {
    to {
      transform: translateY(-2vmin);
    }
  }
</style>
