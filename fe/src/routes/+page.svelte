<script lang="ts">
  import { onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  import { ArrowRight, Play } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import Brand from '$lib/components/Brand.svelte';

  const SAMPLE_URL = 'https://www.youtube.com/watch?v=sgiDZvYZyMQ';

  const features = [
    { num: '01', title: 'Follow along', body: 'Every word lights up as it’s spoken.' },
    { num: '02', title: 'Click to understand', body: 'Meaning, grammar and sound in one card.' },
    { num: '03', title: 'Save what sticks', body: 'Keep the words you want to remember.' }
  ];

  let url = $state('');
  let hint = $state('');
  let shaking = $state(false);
  let inputEl: HTMLInputElement;
  let shakeTimer: ReturnType<typeof setTimeout> | undefined;

  onDestroy(() => clearTimeout(shakeTimer));

  function reject(message: string) {
    hint = message;
    shaking = true;
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => (shaking = false), 420);
    inputEl?.focus();
  }

  function start(raw: string) {
    const value = raw.trim();
    if (!value) {
      reject('Paste a YouTube link first — or try the sample below.');
      return;
    }
    if (!/youtube\.com|youtu\.be/i.test(value)) {
      reject('That doesn’t look like a YouTube link.');
      return;
    }
    hint = '';
    url = '';
    // The study route is not generated yet, so resolve() has no typed route for it.
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    goto(`/study?url=${encodeURIComponent(value)}`);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    start(url);
  }
</script>

<svelte:head>
  <title>Kijk — Learn Dutch from YouTube</title>
  <meta
    name="description"
    content="Paste a Dutch YouTube video and follow every word as it’s spoken. Click any word to see what it means in that sentence."
  />
</svelte:head>

<section
  class={css({
    position: 'relative',
    zIndex: 1,
    minH: '100vh',
    display: 'flex',
    flexDirection: 'column',
    animationName: 'screenIn',
    animationDuration: '280ms',
    animationTimingFunction: 'ease',
    animationFillMode: 'both',
    _motionReduce: {
      animationName: 'none'
    }
  })}
>
  <header
    class={css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '14px',
      p: '20px 32px',
      minH: '68px',
      _mobile: {
        p: '15px 16px',
        minH: '60px'
      }
    })}
  >
    <Brand />
  </header>

  <main
    class={css({
      flex: '1',
      w: 'min(1060px, 100%)',
      mx: 'auto',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      p: 'clamp(18px, 5vh, 54px) 30px 24px',
      _mobile: {
        p: '10px 18px 20px'
      },
      _short: {
        pt: '24px'
      }
    })}
  >
    <div class={css({ maxW: '850px', mx: 'auto', textAlign: 'center' })}>
      <p
        class={css({
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          m: '0 0 20px',
          p: '7px 12px',
          rounded: 'full',
          bg: 'rgba(255, 252, 246, 0.68)',
          border: '1px solid',
          borderColor: 'line',
          fontSize: '11.5px',
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: 'ink-2'
        })}
      >
        <span
          class={css({
            w: '7px',
            h: '7px',
            rounded: 'full',
            bg: 'accent',
            boxShadow: '0 0 0 3px token(colors.accent-wash)'
          })}
        ></span>
        Learn Dutch from YouTube
      </p>

      <h1
        class={css({
          m: '0 0 22px',
          fontFamily: 'serif',
          fontWeight: 500,
          fontSize: 'clamp(43px, 7vw, 76px)',
          lineHeight: '1.02',
          letterSpacing: '-0.035em',
          _mobile: {
            fontSize: 'clamp(39px, 11vw, 56px)'
          },
          '& em': {
            fontStyle: 'italic',
            color: 'accent',
            whiteSpace: 'nowrap'
          }
        })}
      >
        Watch. Read along.<br /><em>Click any word.</em>
      </h1>

      <p
        class={css({
          maxW: '620px',
          mx: 'auto',
          m: '0 auto 32px',
          fontSize: 'clamp(15.5px, 2vw, 18px)',
          lineHeight: '1.56',
          color: 'ink-2',
          _mobile: {
            fontSize: '15.5px',
            mb: '26px'
          }
        })}
      >
        Paste a Dutch YouTube video and follow every word as it’s spoken. Not sure about a word?
        Click it — the meaning is right there, in this sentence.
      </p>

      <form
        class={css({
          maxW: '720px',
          mx: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          p: '9px 10px 9px 18px',
          bg: 'card',
          border: '1px solid',
          borderColor: 'line',
          rounded: '24px',
          boxShadow: 'lg',
          transition: 'border-color 0.2s, box-shadow 0.2s',
          _focusWithin: {
            borderColor: 'rgba(228, 87, 46, 0.65)',
            boxShadow: 'focus'
          },
          '&[data-shaking="true"]': {
            animationName: 'shake',
            animationDuration: '360ms',
            animationTimingFunction: 'ease',
            _motionReduce: {
              animationName: 'none'
            }
          },
          _mobile: {
            p: '8px 8px 8px 14px',
            gap: '7px',
            rounded: '21px'
          }
        })}
        data-shaking={shaking}
        novalidate
        onsubmit={handleSubmit}
      >
        <span
          class={css({
            flex: 'none',
            display: 'flex',
            w: '26px',
            h: '26px',
            _mobile: {
              w: '23px',
              h: '23px'
            }
          })}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" class={css({ display: 'block', w: '100%', h: '100%' })}>
            <rect
              x="2"
              y="5"
              width="20"
              height="14"
              rx="4.5"
              class={css({ fill: 'youtube-red' })}
            />
            <path d="M10 9.2l6 2.8-6 2.8z" class={css({ fill: 'white' })} />
          </svg>
        </span>

        <input
          bind:this={inputEl}
          bind:value={url}
          type="text"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          placeholder="Paste a YouTube link"
          aria-label="YouTube link"
          class={css({
            flex: '1',
            minW: '0',
            border: '0',
            bg: 'transparent',
            p: '13px 2px',
            fontSize: '16px',
            color: 'ink',
            outline: 'none',
            _focusVisible: {
              outline: 'none'
            },
            '&::placeholder': {
              color: 'placeholder'
            },
            _mobile: {
              p: '12px 1px',
              fontSize: '15px'
            }
          })}
          oninput={() => (hint = '')}
        />

        <button
          type="submit"
          class={css({
            flex: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            border: '0',
            rounded: '16px',
            bg: 'accent',
            color: 'white',
            fontWeight: 700,
            fontSize: '15.5px',
            p: '14px 18px 14px 22px',
            boxShadow: 'accent',
            transition: 'transform 0.15s, background 0.15s, box-shadow 0.15s',
            _hover: {
              bg: 'accent-deep',
              transform: 'translateY(-1px)',
              boxShadow: 'accent-hover'
            },
            '& svg': {
              w: '17px',
              h: '17px'
            },
            _mobile: {
              p: '12px 14px 12px 16px',
              fontSize: '14.5px',
              rounded: '14px'
            },
            _narrow: {
              p: '12px 12px 12px 14px',
              gap: '4px',
              '& svg': {
                display: 'none'
              }
            }
          })}
        >
          Start
          <ArrowRight strokeWidth={2.3} />
        </button>
      </form>

      <p
        class={css({
          minH: '21px',
          m: '10px 0 0',
          fontSize: '13.5px',
          fontWeight: 600,
          color: 'accent-deep'
        })}
        role="status"
      >
        {hint}
      </p>

      <div
        class={css({
          mt: '2px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          flexWrap: 'wrap',
          fontSize: '14px',
          color: 'muted'
        })}
      >
        <span>No link handy?</span>
        <button
          type="button"
          class={css({
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            p: '6px 13px 6px 7px',
            rounded: 'full',
            border: '1px solid',
            borderColor: 'line',
            bg: 'rgba(255, 252, 246, 0.7)',
            fontSize: '13.5px',
            fontWeight: 600,
            color: 'ink',
            transition: 'border-color 0.15s, background 0.15s, transform 0.15s',
            _hover: {
              borderColor: 'rgba(228, 87, 46, 0.5)',
              bg: 'card',
              transform: 'translateY(-1px)'
            }
          })}
          onclick={() => start(SAMPLE_URL)}
        >
          <span
            class={css({
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              w: '22px',
              h: '22px',
              rounded: 'full',
              bg: 'ink',
              color: 'white',
              '& svg': {
                w: '9px',
                h: '9px',
                ml: '1px'
              }
            })}
          >
            <Play fill="currentColor" strokeWidth={0} />
          </span>
          Try a sample lesson
        </button>
      </div>
    </div>

    <div
      class={css({
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '24px',
        maxW: '900px',
        w: '100%',
        m: 'clamp(38px, 7vh, 72px) auto 0',
        pt: '26px',
        borderTop: '1px solid',
        borderColor: 'line',
        _mobile: {
          gridTemplateColumns: '1fr',
          gap: '14px',
          mt: '34px',
          pt: '20px'
        },
        _short: {
          display: 'none'
        }
      })}
    >
      {#each features as feature (feature.num)}
        <div
          class={css({
            display: 'flex',
            alignItems: 'flex-start',
            gap: '11px',
            textAlign: 'left',
            _mobile: {
              px: '4px'
            }
          })}
        >
          <span
            class={css({
              fontFamily: 'mono',
              fontSize: '10.5px',
              letterSpacing: '0.06em',
              color: 'accent',
              pt: '3px'
            })}
          >
            {feature.num}
          </span>
          <div>
            <strong
              class={css({
                display: 'block',
                m: '0 0 4px',
                fontSize: '14.5px',
                letterSpacing: '-0.01em'
              })}
            >
              {feature.title}
            </strong>
            <p class={css({ m: '0', fontSize: '13px', lineHeight: '1.45', color: 'muted' })}>
              {feature.body}
            </p>
          </div>
        </div>
      {/each}
    </div>
  </main>
</section>
