// A non-sensitive tab marker only; never authority or persistent browser state.
const sender = crypto.randomUUID();
export const authChannelName = 'dis-os-auth-context';

export function listenForAuthChanges(refresh: () => void) {
  const channel = new BroadcastChannel(authChannelName);
  channel.onmessage = (event: MessageEvent<unknown>) => {
    const data = event.data;
    if (
      typeof data === 'object' &&
      data !== null &&
      'sender' in data &&
      data.sender === sender
    )
      return;
    refresh();
  };
  return () => channel.close();
}

export function notifyAuthChange() {
  const channel = new BroadcastChannel(authChannelName);
  channel.postMessage({ sender });
  channel.close();
}
