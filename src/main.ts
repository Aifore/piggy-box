import { mount } from 'svelte'
import App from './App.svelte'
import './app.css'
import { initAudio } from './lib/audio'
import { pwa } from './lib/pwa.svelte'

initAudio()
pwa.start()

// 双指缩放和长按菜单会打断游戏（iOS 会忽略 viewport 里的 user-scalable=no）
for (const type of ['gesturestart', 'contextmenu', 'dragstart'])
  document.addEventListener(type, (event) => event.preventDefault())

mount(App, { target: document.getElementById('app')! })
