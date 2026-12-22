<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte'

  /** 要按住一会儿才生效的按钮，挡住孩子的随手一点 */
  let {
    seconds = 1.5,
    label,
    onhold,
    children,
  }: { seconds?: number; label: string; onhold: () => void; children: Snippet } = $props()

  let holding = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  function start() {
    if (holding) return
    holding = true
    timer = setTimeout(() => {
      holding = false
      onhold()
    }, seconds * 1000)
  }

  function cancel() {
    clearTimeout(timer)
    holding = false
  }

  onDestroy(cancel)

  const isPress = (event: KeyboardEvent) => event.key === ' ' || event.key === 'Enter'
</script>

<button
  class={{ holding }}
  style="--seconds:{seconds}s"
  aria-label={label}
  onpointerdown={start}
  onpointerup={cancel}
  onpointerleave={cancel}
  onpointercancel={cancel}
  onblur={cancel}
  onkeydown={(event) => isPress(event) && start()}
  onkeyup={(event) => isPress(event) && cancel()}
>
  <span class="fill"></span>
  <span class="content">{@render children()}</span>
</button>

<style>
  button {
    position: relative;
    overflow: hidden;
    padding: 12px 18px;
    border-radius: 99px;
    background: #ffffffb3;
    font-size: 15px;
    white-space: nowrap;
    touch-action: none;
  }

  .fill {
    position: absolute;
    inset: 0;
    background: #ffd95e;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.2s;
  }

  .holding .fill {
    transform: scaleX(1);
    transition: transform var(--seconds) linear;
  }

  .content {
    position: relative;
  }
</style>
