<script lang="ts">
  import { onMount } from 'svelte';
  import favicon from '$lib/assets/favicon.svg';
  import { preferredLanguage } from '$lib/language.svelte';
  import { savedWordsStore } from '$lib/study/saved-words.svelte';
  import '../app.css';

  let { children } = $props();

  onMount(() => {
    void preferredLanguage.load();
    void savedWordsStore.load();
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
