import { expect, it, vi } from 'vitest';
import {
  authChannelName,
  listenForAuthChanges,
  notifyAuthChange,
} from './auth-notifications';

it('real channel delivery ignores our own secondary channel but refreshes a different tab', async () => {
  const refresh = vi.fn();
  const close = listenForAuthChanges(refresh);
  const other = new BroadcastChannel(authChannelName);
  try {
    notifyAuthChange();
    other.postMessage({ sender: 'another-fictional-tab' });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(refresh).toHaveBeenCalledTimes(1);
  } finally {
    close();
    other.close();
  }
});
