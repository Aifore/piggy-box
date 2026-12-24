<script lang="ts">
  import { untrack } from 'svelte'
  import BigPig from '../../art/BigPig.svelte'
  import brush from '../../art/things/brush.svg'
  import sponge from '../../art/things/sponge.svg'
  import { playSound } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { fanfare, pop } from '../../lib/synth'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import Dress from './Dress.svelte'
  import Scrub from './Scrub.svelte'
  import { makeOutfit, plans, wardrobe } from './wardrobe'

  let { paused, level, ...ending }: GameProps = $props()

  type Scene = 'brush' | 'wash' | 'dress' | 'party'
  let scene = $state<Scene>('brush')
  const outfit = untrack(() => makeOutfit(level))

  const stains = [
    { x: 128, y: 226, r: 15 },
    { x: 178, y: 214, r: 13 },
    { x: 226, y: 230, r: 15 },
    { x: 276, y: 220, r: 13 },
    { x: 126, y: 312, r: 13 },
    { x: 200, y: 322, r: 15 },
    { x: 272, y: 310, r: 14 },
    { x: 152, y: 334, r: 12 },
    { x: 246, y: 330, r: 12 },
    { x: 298, y: 232, r: 12 },
    { x: 152, y: 200, r: 11 },
    { x: 202, y: 238, r: 11 },
    { x: 250, y: 203, r: 11 },
    { x: 176, y: 304, r: 11 },
    { x: 224, y: 306, r: 11 },
  ]
  const mud = [
    { x: 96, y: 66, r: 15 },
    { x: 212, y: 146, r: 17 },
    { x: 78, y: 214, r: 14 },
    { x: 150, y: 250, r: 21 },
    { x: 196, y: 288, r: 14 },
    { x: 104, y: 300, r: 15 },
    { x: 222, y: 230, r: 14 },
    { x: 84, y: 150, r: 14 },
    { x: 176, y: 58, r: 14 },
    { x: 126, y: 104, r: 12 },
    { x: 180, y: 196, r: 13 },
    { x: 218, y: 96, r: 12 },
  ]

  const guests = [
    { name: '牙刷', image: brush },
    { name: '海绵', image: sponge },
    ...outfit.wear.map((id) => wardrobe[id]),
  ]

  function go(next: Scene) {
    scene = next
    if (next === 'party') {
      playSound(fanfare)
    } else playSound(pop(4))
  }
</script>

{#if scene === 'brush'}
  <Scrub
    {paused}
    width={400}
    height={400}
    spots={stains.slice(0, plans[level].stains)}
    color="#b9a23c"
    tool={brush}
    toolSize={150}
    tip={{ x: 0.2, y: 0.6 }}
    label="给小猪刷牙"
    ondone={() => go('wash')}
  >
    {#snippet children(done)}
      <path d="M52 110Q18 4 76 8Q132 18 150 76Z" fill="#f08ba6" />
      <path d="M348 110Q382 4 324 8Q268 18 250 76Z" fill="#f08ba6" />
      <ellipse cx="200" cy="216" rx="186" ry="180" fill="#ffb3c4" />
      <circle cx="48" cy="214" r="26" fill="#ff93ac" /><circle cx="352" cy="214" r="26" fill="#ff93ac" />
      {#if done}
        <path
          d="M106 104q18-20 36 0M258 104q18-20 36 0"
          fill="none"
          stroke="#3b2b33"
          stroke-width="9"
          stroke-linecap="round"
        />
      {:else}
        <g fill="#3b2b33"><circle cx="124" cy="98" r="15" /><circle cx="276" cy="98" r="15" /></g>
        <g fill="#fff"><circle cx="129" cy="92" r="5" /><circle cx="281" cy="92" r="5" /></g>
      {/if}
      <ellipse cx="200" cy="128" rx="54" ry="36" fill="#f58ea8" />
      <ellipse cx="182" cy="128" rx="9" ry="14" fill="#b54f6d" /><ellipse cx="218" cy="128" rx="9" ry="14" fill="#b54f6d" />
      <rect x="74" y="180" width="252" height="176" rx="78" fill="#8c2f4a" />
      <ellipse cx="200" cy="286" rx="70" ry="40" fill="#ff7f93" />
      <g fill="#fff" stroke="#f0dfe4" stroke-width="3">
        {#each { length: 4 }, i}
          <rect x={102 + i * 49.500} y="188" width="47" height="56" rx="12" />
          <rect x={102 + i * 49.500} y="296" width="47" height="48" rx="12" />
        {/each}
      </g>
    {/snippet}
  </Scrub>
{:else if scene === 'wash'}
  <Scrub
    {paused}
    width={300}
    height={330}
    spots={mud.slice(0, plans[level].mud)}
    color="#8a5f3c"
    tool={sponge}
    toolSize={84}
    label="给小猪洗澡"
    ondone={() => go('dress')}
  >
    {#snippet children(done)}<BigPig mood={done ? 'yay' : 'idle'} />{/snippet}
  </Scrub>
{:else if scene === 'dress'}
  <Dress {paused} seconds={patience(level)} hue={level * 60} {outfit} ondone={() => go('party')} />
{:else}
  <Party friends={guests} onpoke={(i) => playSound(pop(i + 2))} {level} {...ending} />
{/if}
