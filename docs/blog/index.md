---
title: Blog
---
<script setup>
import { data } from './index.data.mjs'
const posts = data.filter(p => p.url !== '/blog/')
</script>

# Blog

<ul><li v-for="p in posts" :key="p.url"><a :href="p.url">{{ p.frontmatter.title }}</a>: {{ p.frontmatter.description }}</li></ul>
