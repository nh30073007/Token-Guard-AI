export class DashboardSocket {
  private listeners: ((data: unknown) => void)[] = [];

  connect() {
    // Direct gateway WebSocket access is disabled pending authenticated monitoring.
    // This method remains as a compatibility-safe no-op.
  }

  onMessage(callback: (data: unknown) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }
}

export const socket = new DashboardSocket();
