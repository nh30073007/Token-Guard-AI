export class DashboardSocket {
  private ws: WebSocket | null = null;
  private listeners: ((data: any) => void)[] = [];

  connect() {
    // Connect to the gateway WebSocket
    this.ws = new WebSocket('ws://localhost:8000/v1/ws');
    
    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.listeners.forEach(cb => cb(data));
      } catch (e) {
        console.error("Failed to parse WebSocket message", e);
      }
    };

    this.ws.onclose = () => {
      console.log("WebSocket disconnected. Reconnecting in 3s...");
      setTimeout(() => this.connect(), 3000); // Auto-reconnect
    };
  }

  onMessage(callback: (data: any) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }
}

export const socket = new DashboardSocket();