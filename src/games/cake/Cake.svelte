<script lang="ts">
  import { untrack } from 'svelte'
  import { animalIds, animals } from '../../art/animals'
  import { playSound, sayHello } from '../../lib/audio'
  import { shuffle } from '../../lib/shuffle'
  import { fanfare } from '../../lib/synth'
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
    playSound(fanfare)
  }
</script>

{#if scene === 'mix'}
  <Mix {paused} ondone={() => (scene = 'decorate')} />
{:else if scene === 'decorate'}
  <Decorate {paused} layers={plans[level].layers} {order} guest={guests[0]} ondone={celebrate} />
{:else}
  <Party
    friends={guests.map((id) => animals[id])}
    onpoke={(i) => sayHello(guests[i])}
    {level}
    {...ending}
  />
{/if}
