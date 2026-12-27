<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { LANGUAGES, isLanguageCode, type LanguageCode } from '$lib/languages';

  let {
    value,
    onChange
  }: {
    value: LanguageCode;
    onChange: (code: LanguageCode) => void;
  } = $props();

  function handleChange(event: Event) {
    const next = (event.currentTarget as HTMLSelectElement).value;
    if (isLanguageCode(next)) onChange(next);
  }

  const wrap = css({
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center'
  });

  const select = css({
    appearance: 'none',
    cursor: 'pointer',
    border: '1px solid',
    borderColor: 'line',
    bg: 'rgba(255, 252, 246, 0.78)',
    color: 'ink',
    rounded: '10px',
    py: '7px',
    pl: '11px',
    pr: '30px',
    fontSize: '12.5px',
    fontWeight: 600,
    lineHeight: 1.2,
    transition: 'border-color 0.14s, background 0.14s',
    _hover: {
      bg: 'card',
      borderColor: 'rgba(228, 87, 46, 0.45)'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '2px'
    }
  });

  const caret = css({
    position: 'absolute',
    right: '9px',
    top: '50%',
    transform: 'translateY(-50%)',
    pointerEvents: 'none',
    color: 'muted'
  });
</script>

<span class={wrap}>
  <select class={select} {value} aria-label="Lesson language" onchange={handleChange}>
    {#each LANGUAGES as language (language.code)}
      <option value={language.code} selected={language.code === value}>
        {language.flag}
        {language.label}
      </option>
    {/each}
  </select>
  <ChevronDown class={caret} size={14} strokeWidth={2.3} aria-hidden="true" />
</span>
