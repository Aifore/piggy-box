<script lang="ts">
  import { isInstalled, isIOS } from '../lib/platform'
  import { pwa } from '../lib/pwa.svelte'
  import { changeSettings, settings } from '../lib/settings.svelte'

  let { onclose }: { onclose: () => void } = $props()

  const limits = [0, 10, 15, 20, 30]
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose()} />

<div class="backdrop">
  <div class="panel" role="dialog" aria-modal="true" aria-labelledby="parent-title">
    <header>
      <h2 id="parent-title">家长设置</h2>
      <button class="done" onclick={onclose}>完成</button>
    </header>

    <label>
      <span>音效和动物叫声</span>
      <input
        type="checkbox"
        checked={settings.sound}
        onchange={(event) => changeSettings({ sound: event.currentTarget.checked })}
      />
    </label>
    <label>
      <span>语音说出名字</span>
      <input
        type="checkbox"
        checked={settings.voice}
        onchange={(event) => changeSettings({ voice: event.currentTarget.checked })}
      />
    </label>

    <fieldset>
      <legend>每次玩多久</legend>
      <div class="limits">
        {#each limits as minutes (minutes)}
          <button
            aria-pressed={settings.limitMinutes === minutes}
            onclick={() => changeSettings({ limitMinutes: minutes })}
          >
            {minutes === 0 ? '不限' : `${minutes} 分钟`}
          </button>
        {/each}
      </div>
      <p>到时间小猪会睡觉。休息 30 分钟后自动醒来，家长也可以长按唤醒。</p>
    </fieldset>

    <section>
      <p class="status">
        {#if pwa.offlineReady}
          <b class="ok">已可离线游玩</b>
        {:else}
          <b>还不能离线玩，请保持联网片刻</b>
        {/if}
      </p>
      {#if !isInstalled}
        <p>
          {#if isIOS}
            安装到桌面：在 Safari 里点“分享”，选“添加到主屏幕”。装好后先联网从桌面图标打开一次。
          {:else}
            安装到桌面：在浏览器菜单里选“安装应用”或“添加到主屏幕”。
          {/if}
        </p>
      {/if}
      {#if pwa.updateReady}
        <button class="update" onclick={() => pwa.applyUpdate()}>新版本已下载好，立即更新</button>
      {/if}
    </section>
  </div>
</div>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: grid;
    place-items: center;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
    background: #4a344080;
  }

  .panel {
    width: 100%;
    max-width: 460px;
    max-height: 100%;
    overflow-y: auto;
    padding: 20px 22px;
    border-radius: 24px;
    background: #fff;
    font-size: 17px;
    line-height: 1.5;
  }

  header,
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 52px;
  }

  h2 {
    margin: 0;
    font-size: 22px;
  }

  .done {
    min-height: 44px;
    padding: 0 6px;
    font-weight: 700;
    color: #2565c4;
  }

  input {
    width: 26px;
    height: 26px;
    accent-color: #3f9d3c;
  }

  fieldset {
    margin: 10px 0 16px;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0 0 8px;
  }

  .limits {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
    gap: 8px;
  }

  .limits button {
    white-space: nowrap;
    min-height: 46px;
    border-radius: 12px;
    background: #f1ecee;
    font-size: 16px;
  }

  .limits button[aria-pressed='true'] {
    background: #2f7d2d;
    color: #fff;
    font-weight: 700;
  }

  p {
    margin: 8px 0 0;
    font-size: 15px;
    color: #76606b;
  }

  section {
    padding-top: 6px;
    border-top: 1px solid #eee5e8;
  }

  .status {
    font-size: 17px;
    color: inherit;
  }

  .ok {
    color: #2f7d2d;
  }

  .update {
    width: 100%;
    min-height: 48px;
    margin-top: 12px;
    border-radius: 12px;
    background: #2565c4;
    color: #fff;
    font-weight: 700;
  }
</style>
