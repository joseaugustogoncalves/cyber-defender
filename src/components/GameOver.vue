<script setup>
import {ref,onMounted} from 'vue'
import QRCode from 'qrcode'
defineProps({score:Number,record:Number});defineEmits(['restart']);const qr=ref(''),error=ref(false)
onMounted(async()=>{try{qr.value=await QRCode.toDataURL('CODE-EXPERIENCE-MOTION-2026',{width:260,margin:4})}catch{error.value=true}})
</script>
<template><section class="panel result"><p class="green">MISSION FINISHED</p><h2>GAME OVER_</h2><strong class="score">{{score}}</strong><p>RECORDE: {{record}}</p><img v-if="qr" :src="qr" alt="QR Code de conclusão Motion Gaming"><p v-if="error">Não foi possível gerar o QR Code.</p><p>Lê o QR Code no Code Experience para receber 200 XP.</p><button @click="$emit('restart')">NOVO JOGADOR →</button></section></template>
