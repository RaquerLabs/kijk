export function loadingSteps(languageLabel: string) {
  return [`Reading ${languageLabel} captions`, 'Timing every word', 'Preparing meanings'];
}

const STEP_COMPLETE_AT_MS = [700, 1400, 2050];
const FINISH_AT_MS = 2500;

export function createLoadingProgress(onDone: () => void) {
  let completed = $state(0);
  let timers: ReturnType<typeof setTimeout>[] = [];

  function stop() {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
  }

  function start() {
    stop();
    completed = 0;

    STEP_COMPLETE_AT_MS.forEach((delay, index) => {
      timers.push(
        setTimeout(() => {
          completed = index + 1;
        }, delay)
      );
    });
    timers.push(setTimeout(onDone, FINISH_AT_MS));
  }

  return {
    get completed() {
      return completed;
    },
    start,
    stop
  };
}
