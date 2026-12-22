<!-- 首页和游戏共用的背景：天空、云和小山坡 -->
<script lang="ts"></script>

<div class="scene" aria-hidden="true">
  <div class="sun"></div>
  <svg class="cloud a" viewBox="0 0 160 70"><path d="M30 68a24 24 0 0 1 2-48 36 36 0 0 1 66-6 28 28 0 0 1 34 54Z" /></svg>
  <svg class="cloud b" viewBox="0 0 160 70"><path d="M30 68a24 24 0 0 1 2-48 36 36 0 0 1 66-6 28 28 0 0 1 34 54Z" /></svg>
  <svg class="hills" viewBox="0 0 1000 200" preserveAspectRatio="none">
    <path d="M0 90Q250-40 560 80T1000 50V200H0Z" fill="#a9dc8c" />
    <path d="M0 140Q280 50 600 130T1000 100V200H0Z" fill="#86cb6b" />
  </svg>
</div>

<style>
  .scene {
    position: absolute;
    inset: 0;
    background: linear-gradient(#bfe6f5, #e9f7ee 75%);
    pointer-events: none;
  }

  .sun {
    position: absolute;
    top: -9vmin;
    right: -9vmin;
    width: 34vmin;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #ffd95e;
    box-shadow: 0 0 0 5vmin #ffd95e40;
  }

  .cloud {
    position: absolute;
    fill: #fff;
    opacity: 0.85;
    animation: drift 40s ease-in-out infinite alternate;
  }

  .cloud.a {
    top: 20%;
    left: 4%;
    width: 24vmin;
  }

  .cloud.b {
    top: 42%;
    right: 8%;
    width: 17vmin;
    animation-duration: 55s;
    animation-direction: alternate-reverse;
  }

  .hills {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 24%;
  }

  @keyframes drift {
    to {
      transform: translateX(14vw);
    }
  }
</style>
