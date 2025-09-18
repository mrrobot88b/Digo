type Handler = (data?: any) => void;
const events: Record<string, Handler[]> = {};

export const eventBus = {
  emit(event: string, data?: any) {
    if (events[event]) {
      events[event].forEach(handler => handler(data));
    }
  },
  on(event: string, handler: Handler) {
    if (!events[event]) {
      events[event] = [];
    }
    events[event].push(handler);
    return () => {
      events[event] = events[event].filter(h => h !== handler);
    };
  },
};
