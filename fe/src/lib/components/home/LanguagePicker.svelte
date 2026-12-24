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

  const select = css({
    appearance: 'none',
    cursor: 'pointer',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    color: 'ink',
    rounded: '8px',
    py: '8px',
    pl: '13px',
    pr: '34px',
    fontSize: '13.5px',
    fontWeight: 600,
    lineHeight: 1.2,
    boxShadow: '0 1px 3px rgba(48, 37, 20, 0.05)',
    transition: 'border-color 0.15s, box-shadow 0.15s',
    _hover: {
      borderColor: 'rgba(228, 87, 46, 0.45)'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '2px'
    },
    _mobile: {
      py: '7px',
      pl: '11px',
      pr: '30px',
      fontSize: '12.5px'
    }
  });

  const caret = css({
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    pointerEvents: 'none',
    color: 'muted'
  });
</script>

<div
  class={css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    flexWrap: 'wrap',
    m: '0 auto 14px'
  })}
>
  <span
    class={css({
      fontSize: '11px',
      fontWeight: 700,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      color: 'muted'
    })}
  >
    Lesson language
  </span>
  <span class={css({ position: 'relative', display: 'inline-flex', alignItems: 'center' })}>
    <select class={select} {value} aria-label="Lesson language" onchange={handleChange}>
      {#each LANGUAGES as language (language.code)}
        <option value={language.code} selected={language.code === value}
          >{language.flag} {language.label}</option
        >
      {/each}
    </select>
    <ChevronDown class={caret} size={15} strokeWidth={2.3} aria-hidden="true" />
  </span>
</div>
