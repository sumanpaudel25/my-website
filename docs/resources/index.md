---
title: Resources
---
<script setup>
import { data } from './index.data.mjs'
const groups = ['Tools','Excel sheets','Norms','PDFs','Software']
const of = g => data.filter(p => p.frontmatter.category === g)
</script>

# Resources

<div v-for="g in groups" :key="g">
  <h2 :id="g.toLowerCase().replace(' ', '-')">{{ g }}</h2>
  <ul><li v-for="p in of(g)" :key="p.url"><a :href="p.url">{{ p.frontmatter.title }}</a>: {{ p.frontmatter.description }}</li></ul>
  <p v-if="!of(g).length">Coming soon.</p>
</div>
