import { goto } from '$app/navigation';
import { resolve } from '$app/paths';

export function openLesson(videoId: string) {
  goto(resolve('/v/[videoId]', { videoId }));
}

export function openHome() {
  goto(resolve('/'));
}
