<script setup>
import {ref} from 'vue'
import CameraPreview from './components/CameraPreview.vue'
import GameHUD from './components/GameHUD.vue'
import GameOver from './components/GameOver.vue'
import {usePoseDetection} from './composables/usePoseDetection'
import {useGameEngine} from './composables/useGameEngine'
const camera=ref(null),canvas=ref(null),loading=ref(false)
const {ready,detected,direction,shield:gesture,landmarks,error,initialize,stop}=usePoseDetection()
const {score,lives,time,state,shield,record,start,reset}=useGameEngine(direction,gesture,detected)
async function enable(){loading.value=true;try{await initialize(camera.value.video)}finally{loading.value=false}}
function restart(){reset()}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
</script>
<template><main class="shell"><header><div><small>CODE EXPERIENCE // ARCADE_01</small><h1>CYBER DEFENDER<span>_</span></h1></div><button @click="fullscreen">ECRÃ INTEIRO</button></header><GameHUD v-bind="{score,lives,time,shield,record}"/><div class="layout"><section class="arena"><canvas ref="canvas" width="800" height="500"></canvas><div v-if="state==='idle'" class="cover"><h2>READY TO PLAY?</h2><p>Inclina o tronco para mover a nave. Levanta os braços para ativar o escudo.</p><button v-if="!ready" :disabled="loading" @click="enable">{{loading?'A INICIAR...':'ATIVAR CÂMARA'}}</button><button v-else :disabled="!detected" @click="start(canvas)">INICIAR MISSÃO →</button><p v-if="error" role="alert">{{error}}</p></div><div v-if="state==='playing'&&!detected" class="cover"><h2>PAUSA_</h2><p>Volta à posição da câmara.</p></div><GameOver v-if="state==='finished'" class="cover" :score="score" :record="record" @restart="restart"/></section><aside><CameraPreview ref="camera" :landmarks="landmarks" :detected="detected"/><section class="panel"><h2>CONTROLOS_</h2><p>← Inclinar à esquerda</p><p>→ Inclinar à direita</p><p>↑ Levantar ambos os braços</p><p class="green">Verde: +20 pontos</p><p class="orange">Vermelho: perde uma vida</p><button v-if="ready" @click="reset();stop()">DESLIGAR CÂMARA</button></section></aside></div></main></template>
