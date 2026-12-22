<script lang="ts">
  import { animalIds, animals } from '../../art/animals'
  import { sayHello, speak, stopSpeaking } from '../../lib/audio'
  import { shuffle } from '../../lib/shuffle'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import Decorate from './Decorate.svelte'
  import Mix from './Mix.svelte'

  let { paused, onexit }: GameProps = $props()

  let scene = $state<'mix' | 'decorate' | 'party'>('mix')
  /** 来吃蛋糕的小动物 */
  let guests = $state.raw(shuffle(animalIds).slice(0, 5))

  function celebrate() {
    scene = 'party'
    if (!paused) speak('小动物们都来吃蛋糕啦！谢谢你！', 0.8)
  }

  function again() {
    stopSpeaking()
    guests = shuffle(animalIds).slice(0, 5)
    scene = 'mix'
  }
</script>

{#if scene === 'mix'}
  <Mix {paused} ondone={() => (scene = 'decorate')} />
{:else if scene === 'decorate'}
  <Decorate {paused} ondone={celebrate} />
{:else}
  <Party
    friends={guests.map((id) => animals[id])}
    onpoke={(i) => sayHello(guests[i], animals[guests[i]].name)}
    {onexit}
    onagain={again}
  />
{/if}
