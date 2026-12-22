<script lang="ts">
  import { outline, SIDE, toPath } from './jigsaw'

  /** 一块拼图。大小等于一格，凸出来的部分画在格子外面。 */
  let {
    image,
    columns,
    rows,
    at,
  }: { image: string; columns: number; rows: number; at: number } = $props()

  const id = $props.id()
  const column = $derived(at % columns)
  const row = $derived(Math.floor(at / columns))
  const w = $derived(SIDE / columns)
  const h = $derived(SIDE / rows)
  const margin = $derived(Math.min(w, h) * 0.26)
  const path = $derived(toPath(outline(columns, rows, column, row)))
</script>

<svg
  viewBox="{column * w - margin} {row * h - margin} {w + margin * 2} {h + margin * 2}"
  style="left:{(-margin / w) * 100}%;top:{(-margin / h) * 100}%;width:{(1 + (margin * 2) / w) * 100}%;height:{(1 +
    (margin * 2) / h) *
    100}%"
>
  <clipPath {id}><path d={path} /></clipPath>
  <image href={image} width={SIDE} height={SIDE} clip-path="url(#{id})" />
  <path d={path} fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" />
</svg>

<style>
  svg {
    position: absolute;
    pointer-events: none;
  }
</style>
