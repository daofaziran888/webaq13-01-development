<script setup lang="ts">
import { ref } from 'vue'
import { subject, issued, saveFile, type Ticket } from '@/hydro/journal'
import { bulletin, inspect, release, result } from '@/hydro/bulletin'
const { topic }=defineProps<{topic:string}>()
const spec=subject(topic), queue=issued(topic)
const selected=ref<Ticket>(), error=ref(''), reviewer=ref('西班'), history=ref(bulletin(topic))
async function readFile(event:Event) {
  const file=(event.target as HTMLInputElement).files?.[0]
  if (!file) return
  error.value=''
  try { selected.value=inspect(await file.text(),topic) }
  catch(e) { error.value=String(e) }
}
function publish() {
  if (!selected.value) return
  release(selected.value,reviewer.value)
  history.value=bulletin(topic)
}
</script>
<template>
<section class="river">
  <h2>{{spec.report}}</h2>
  <RouterLink :to="'/survey/'+topic">回到{{spec.name}}</RouterLink>
  <div class="panel">
    <label>复核班 <select v-model="reviewer"><option>东班</option><option>西班</option></select></label>
    <label>导入观测单 <input type="file" accept="application/json" @change="readFile"></label>
    <p v-if="error" role="alert">{{error}}</p>
    <div v-for="t in queue" :key="t.no"><button @click="selected=t">取用{{t.station}}{{t.edition}} {{t.no}}</button></div>
    <article v-if="selected" data-testid="proof">
      <div>{{selected.no}} · {{selected.station}}{{selected.edition}} · {{selected.operator}} · {{selected.reference}}</div>
      <div v-for="r in selected.rows" :key="r.point">{{r.time}}　{{r.point}}　{{r.value}} {{spec.unit}}</div>
      <div>{{selected.memo}}</div>
      <b>{{spec.method}} {{result(selected)}} {{spec.unit}}</b>
    </article>
    <button :disabled="!selected" @click="publish">核发成果</button>
  </div>
  <h3>已发成果</h3>
  <div v-for="r in history" :key="r.ticket.no" data-testid="published">{{r.ticket.no}} · {{r.ticket.station}}{{r.ticket.edition}} · {{r.reviewer}} · {{r.value}} {{spec.unit}} <button @click="saveFile(r.ticket)">取回依据</button></div>
</section>
</template>
