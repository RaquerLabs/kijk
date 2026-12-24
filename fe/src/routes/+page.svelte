<script lang="ts">
  import { css } from 'styled-system/css';
  import { BrandHeader } from '$lib/components';
  import { CachedVideosDialog, Features, LanguagePicker, StartForm } from '$lib/components/home';
  import {
    DEFAULT_LANGUAGE_CODE,
    isLanguageCode,
    loadPreferredLanguage,
    savePreferredLanguage,
    type LanguageCode
  } from '$lib/languages';
  import type { CachedVideo } from '$lib/lesson';
  import { openLesson } from '$lib/navigation';

  let language = $state<LanguageCode>(loadPreferredLanguage());
  let cachedVideosOpen = $state(false);

  function selectLanguage(code: LanguageCode) {
    language = code;
    savePreferredLanguage(code);
  }

  function openCachedVideo(video: CachedVideo) {
    cachedVideosOpen = false;
    const videoLanguage = isLanguageCode(video.languageCode)
      ? video.languageCode
      : DEFAULT_LANGUAGE_CODE;
    selectLanguage(videoLanguage);
    openLesson(video.videoId, videoLanguage);
  }
</script>

<svelte:head>
  <title>Kijk — Learn languages from YouTube</title>
  <meta
    name="description"
    content="Paste a YouTube video and follow every word as it’s spoken. Click any word to see what it means in that sentence."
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
  <BrandHeader />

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
          rounded: '8px',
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
            rounded: '8px',
            bg: 'accent',
            boxShadow: '0 0 0 3px token(colors.accent-wash)'
          })}
        ></span>
        Learn Languages from YouTube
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
        Paste a YouTube video and follow every word as it’s spoken. Not sure about a word? Click it
        — the meaning is right there, in this sentence.
      </p>

      <LanguagePicker value={language} onChange={selectLanguage} />

      <StartForm
        onStart={(videoId) => openLesson(videoId, language)}
        onOpenCached={() => (cachedVideosOpen = true)}
      />
    </div>

    <Features />
  </main>
</section>

{#if cachedVideosOpen}
  <CachedVideosDialog onClose={() => (cachedVideosOpen = false)} onSelect={openCachedVideo} />
{/if}
