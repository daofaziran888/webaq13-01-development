<script setup lang="ts">
import { ref, onMounted } from 'vue'
import catalog from '@/hydro/catalog.json'
import { subject, issue, issued, readPart, saveFile, type Sheet, type Reference, type Attachment } from '@/hydro/journal'
const { topic } = defineProps<{topic:string}>()
const spec = subject(topic)
const sheet=ref<Sheet>(), reference=ref<Reference>(), log=ref<Attachment>()
const code=ref('Q1'), operator=ref('东班'), memo=ref(''), open=ref(false), error=ref('')
const tickets=ref(issued(topic))
async function load() {
  const selected=code.value
  error.value=''; sheet.value=undefined; reference.value=undefined; log.value=undefined; open.value=false
  try {
    reference.value=await readPart<Reference>(topic,selected,'reference')
    sheet.value=await readPart<Sheet>(topic,selected,'sheet')
    log.value=await readPart<Attachment>(topic,selected,'log')
  } catch(e) { error.value=String(e) }
}
function sign() {
  if (!sheet.value || !reference.value) return
  issue(topic,sheet.value,reference.value,operator.value,memo.value)
  tickets.value=issued(topic)
}
onMounted(load)
</script>
<template>
<section class="river">
  <h2>{{ spec.name }}</h2>
  <nav><RouterLink v-for="s in catalog" :key="s.key" :to="'/survey/'+s.key">{{s.name}}</RouterLink></nav>
  <div class="panel">
    <label>测次 <select v-model="code" @change="load"><option value="Q1">青溪初测</option><option value="Q2">青溪复测</option><option value="B1">白沙初测</option></select></label>
    <label>签发班 <select v-model="operator"><option>东班</option><option>西班</option></select></label>
    <button @click="load">重新读取</button>
    <p v-if="error" role="alert">{{error}}</p>
    <p v-if="reference" data-testid="reference">{{reference.note}} · {{reference.ref}} · {{reference.signedBy}}</p>
    <article v-if="sheet" data-testid="sheet">
      <strong>{{sheet.station}}{{sheet.edition}} · {{sheet.code}}</strong>
      <div v-for="row in sheet.rows" :key="row.point">{{row.time}}　{{row.point}}　{{row.value}} {{spec.unit}}</div>
    </article>
    <button :disabled="!log" @click="open=!open">{{open?'收起':'查阅'}}{{spec.attachment}}</button>
    <article v-if="log&&open" data-testid="attachment"><b>{{log.serial}}</b><p v-for="line in log.notes" :key="line">{{line}}</p></article>
    <p><label>签发说明 <input v-model="memo" /></label><button :disabled="!sheet||!reference" @click="sign">签发观测单</button></p>
  </div>
  <RouterLink :to="'/check/'+topic">前往{{spec.report}}</RouterLink> · <RouterLink :to="'/'+spec.module">原始台账</RouterLink>
  <p v-for="t in tickets" :key="t.no" data-testid="issued">{{t.no}} {{t.station}}{{t.edition}} {{t.operator}} <button @click="saveFile(t)">下载观测单</button></p>
</section>
</template>
