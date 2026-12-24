<script lang="ts">
  import { css } from 'styled-system/css';
  import Modal from '$lib/components/Modal.svelte';

  let { onClose }: { onClose: () => void } = $props();

  const shortcuts = [
    { keys: ['Space'], action: 'Play or pause the video' },
    { keys: ['←', '→'], action: 'Move 1 second back or forward (hold to move faster)' },
    { keys: ['Ctrl', 'Space'], action: 'Add a stop at the current time' },
    { keys: ['0', '–', '9'], action: 'Replay the stop with that number' },
    { keys: ['Esc'], action: 'Close this dialog or the word card' }
  ];

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<Modal title="Help & shortcuts" subtitle="Everything you can do during a lesson." {onClose}>
  <div class={css({ display: 'flex', flexDirection: 'column', gap: '4px' })}>
    {#each shortcuts as shortcut (shortcut.action)}
      <div
        class={css({
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          p: '9px 4px',
          borderBottom: '1px solid',
          borderColor: 'line-2'
        })}
      >
        <span class={css({ fontSize: '13.5px', color: 'ink-2', lineHeight: 1.4 })}>
          {shortcut.action}
        </span>
        <span
          class={css({ display: 'inline-flex', alignItems: 'center', gap: '4px', flex: 'none' })}
        >
          {#each shortcut.keys as key (key)}
            <kbd
              class={css({
                fontFamily: 'mono',
                fontSize: '11px',
                fontWeight: 700,
                color: 'ink',
                bg: 'paper',
                border: '1px solid',
                borderColor: 'line',
                rounded: '8px',
                p: '3px 6px',
                lineHeight: 1.2
              })}
            >
              {key}
            </kbd>
          {/each}
        </span>
      </div>
    {/each}
  </div>

  <p class={css({ m: '14px 0 0', fontSize: '12.5px', color: 'muted', lineHeight: 1.5 })}>
    Click any word in the transcript to pause and see its meaning. Click a stop or its marker on the
    timeline to replay from there.
  </p>
</Modal>
