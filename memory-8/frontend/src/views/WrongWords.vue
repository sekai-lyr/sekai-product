<template>
  <main>
    <TopNav />
    <section class="page">
      <div class="toolbar hero-bar">
        <div>
          <h1>错题本</h1>
          <p class="muted">答错后会自动保存，刷新页面不会丢失。可以导出表格，也可以直接进入错题复习。</p>
        </div>
        <div class="actions">
          <router-link class="button-link" to="/practice">去复习</router-link>
          <button @click="exportCsv" :disabled="!words.length">导出表格</button>
          <button @click="clearAll" :disabled="!words.length">清空全部</button>
        </div>
      </div>
      <p class="error" v-if="error">{{ error }}</p>
      <section class="panel">
        <p class="empty" v-if="!words.length">暂无错题。</p>
        <ul class="word-list">
          <li v-for="item in words" :key="item.id">
            <div>
              <strong>{{ item.english }}</strong>
              <span>{{ item.chinese }}</span>
              <small>错误次数：{{ item.wrongCount || 1 }} · {{ item.wordType }}</small>
            </div>
            <button @click="remove(item.id)">删除</button>
          </li>
        </ul>
        <button v-if="hasMore" class="primary" :disabled="loading" @click="loadMore">
          {{ loading ? '加载中...' : `加载更多（已加载 ${words.length} 条）` }}
        </button>
      </section>
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { clearWrongWords, deleteWrongWord, listWrongWords } from '../api'
import TopNav from './components/TopNav.vue'

const words = ref([])
const error = ref('')
const page = ref(0)
const size = 50
const hasMore = ref(false)
const loading = ref(false)
onMounted(() => load(true))

async function load(reset) {
  if (loading.value) return
  loading.value = true
  try {
    if (reset) {
      page.value = 0
      words.value = []
    }
    const data = await listWrongWords(page.value, size)
    words.value = reset ? data : [...words.value, ...data]
    hasMore.value = data.length === size
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (!hasMore.value) return
  page.value++
  await load(false)
}

async function remove(id) {
  try {
    await deleteWrongWord(id)
    await load(true)
  } catch (e) {
    error.value = e.message
  }
}

async function clearAll() {
  try {
    await clearWrongWords()
    await load(true)
  } catch (e) {
    error.value = e.message
  }
}

async function exportCsv() {
  try {
    const all = []
    let current = 0
    while (true) {
      const data = await listWrongWords(current, 200)
      all.push(...data)
      if (data.length < 200) break
      current++
    }
    const rows = ['english,chinese,wordType,wrongCount']
    all.forEach(item => {
      rows.push([item.english, item.chinese, item.wordType, item.wrongCount || 1].map(csvCell).join(','))
    })
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'wrong-words.csv'
    link.click()
    URL.revokeObjectURL(link.href)
  } catch (e) {
    error.value = e.message
  }
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}
</script>
