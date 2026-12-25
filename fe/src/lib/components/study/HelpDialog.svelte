<script lang="ts">
  import { css } from 'styled-system/css';
  import { Modal } from '$lib/components';

  let { onClose }: { onClose: () => void } = $props();

  const shortcuts = [
    { keys: ['Space'], action: 'Play or pause the video' },
    { keys: ['←', '→'], action: 'Move 1 second back or forward (hold to move faster)' },
    { keys: ['0', '–', '9'], action: 'Save the current time, or replay the stop if saved' },
    { keys: ['Shift', '0–9'], action: 'Clear the stop with that number' },
    { keys: ['Esc'], action: 'Close this dialog or the word card' }
  ];

  const listClass = css({ display: 'flex', flexDirection: 'column', gap: '4px' });

  const rowClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    p: '9px 4px',
    borderBottom: '1px solid',
    borderColor: 'line-2'
  });

  const actionClass = css({ fontSize: '13.5px', color: 'ink-2', lineHeight: 1.4 });
  const keyGroupClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    flex: 'none'
  });

  const kbdClass = css({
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
  });

  const footerNoteClass = css({
    m: '14px 0 0',
    fontSize: '12.5px',
    color: 'muted',
    lineHeight: 1.5
  });
</script>

<Modal title="Help & shortcuts" subtitle="Everything you can do during a lesson." {onClose}>
  <div class={listClass}>
    {#each shortcuts as shortcut (shortcut.action)}
      <div class={rowClass}>
        <span class={actionClass}>{shortcut.action}</span>
        <span class={keyGroupClass}>
          {#each shortcut.keys as key (key)}
            <kbd class={kbdClass}>{key}</kbd>
          {/each}
        </span>
      </div>
    {/each}
  </div>

  <p class={footerNoteClass}>
    Click any word in the transcript to pause and see its meaning. Click an empty stop slot to save
    the current time, or a saved stop to replay from there.
  </p>
</Modal>
