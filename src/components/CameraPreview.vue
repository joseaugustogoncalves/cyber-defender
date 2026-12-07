<script setup>
import {ref,watch} from 'vue'
const props=defineProps({landmarks:Array,detected:Boolean})
const video=ref(null),overlay=ref(null)
defineExpose({video})
const edges=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]]
watch(()=>props.landmarks,p=>{const c=overlay.value?.getContext('2d');if(!c)return;c.clearRect(0,0,640,480);if(!p?.length)return;c.strokeStyle='#43d46b';c.fillStyle='#f4ed32';c.lineWidth=4;for(const [a,b] of edges){if([p[a],p[b]].some(v=>(v.visibility??1)<.6))continue;c.beginPath();c.moveTo(p[a].x*640,p[a].y*480);c.lineTo(p[b].x*640,p[b].y*480);c.stroke()}for(const v of p){if((v.visibility??1)<.6)continue;c.beginPath();c.arc(v.x*640,v.y*480,4,0,Math.PI*2);c.fill()}},{flush:'post'})
</script>
<template><section class="panel"><h2>BODY TRACKING_</h2><div class="camera"><video ref="video" autoplay muted playsinline></video><canvas ref="overlay" width="640" height="480"></canvas></div><p :class="detected?'green':'orange'">{{detected?'POSE DETECTED':'POSICIONA-TE EM FRENTE À CÂMARA'}}</p></section></template>
