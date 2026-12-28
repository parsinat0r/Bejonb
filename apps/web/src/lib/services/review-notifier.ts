import { toPersianDigits } from '../domain/text/digits';
import { showNotification } from './notifications';

export interface ReviewEligibility {
  enabled: boolean;
  visible: boolean;
  dueCount: number;
  permission: NotificationPermission | 'unsupported';
}

export function createReviewNotifier(options: {
  send?: (dueCount: number) => Promise<boolean>;
} = {}) {
  const send = options.send ?? ((dueCount: number) =>
    showNotification('جعبه مرور', {
      body: `${toPersianDigits(dueCount)} کارت آماده مرور است.`,
      data: { url: '/plan' },
    })
  );
  let notifiedForEpisode = false;

  return {
    async evaluate(state: ReviewEligibility): Promise<boolean> {
      if (state.dueCount <= 0) {
        notifiedForEpisode = false;
        return false;
      }
      if (!state.enabled || !state.visible || state.permission !== 'granted' || notifiedForEpisode) {
        return false;
      }
      const sent = await send(state.dueCount);
      if (sent) notifiedForEpisode = true;
      return sent;
    },
    reset() {
      notifiedForEpisode = false;
    },
  };
}
