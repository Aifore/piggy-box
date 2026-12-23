<script lang="ts">
  import { untrack } from 'svelte'
  import { animalIds, animals } from '../../art/animals'
  import { sayHello, speak } from '../../lib/audio'
  import { shuffle } from '../../lib/shuffle'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import Decorate from './Decorate.svelte'
  import Mix from './Mix.svelte'
  import { makeOrder, plans } from './order'

  let { paused, level, ...ending }: GameProps = $props()

  let scene = $state<'mix' | 'decorate' | 'party'>('mix')
  /** 来吃蛋糕的小动物 */
  const guests = shuffle(animalIds).slice(0, 5)
  const order = untrack(() => makeOrder(level))

  function celebrate() {
    scene = 'party'
    if (!paused) speak('小动物们都来吃蛋糕啦！谢谢你！', 0.8)
  }
</script>

{#if scene === 'mix'}
  <Mix {paused} ondone={() => (scene = 'decorate')} />
{:else if scene === 'decorate'}
  <Decorate {paused} layers={plans[level].layers} {order} guest={guests[0]} ondone={celebrate} />
{:else}
  <Party
    friends={guests.map((id) => animals[id])}
    onpoke={(i) => sayHello(guests[i], animals[guests[i]].name)}
    {level}
    {...ending}
  />
{/if}
