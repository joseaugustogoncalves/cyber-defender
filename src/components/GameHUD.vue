<script setup>
defineProps({score:Number,time:Number,lives:Number,record:Number,shield:String})
</script>
<template><div class="hud"><div v-for="[label,value] in [['SCORE',score],['TIME',time+'s'],['LIVES',lives],['RECORD',record],['SHIELD',shield]]" :key="label"><small>{{label}}</small><strong>{{value}}</strong></div></div></template>
