import type { ClientWsEvent, ConnectionStatus, ServerWsEvent } from '../types';

export interface WsClientHandlers {
  onStatusChange: (status: ConnectionStatus) => void;
  onEvent: (event: ServerWsEvent) => void;
}

export class EdithWsClient {
  private ws: WebSocket | null = null;
  private handlers: WsClientHandlers;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private manuallyClosed = false;

  constructor(handlers: WsClientHandlers) {
    this.handlers = handlers;
  }

  connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.manuallyClosed = false;

    const configuredWsUrl = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();
    const isStaticGithubPages =
      typeof window !== 'undefined' &&
      window.location.hostname.endsWith('.github.io') &&
      !configuredWsUrl;

    if (isStaticGithubPages) {
      this.handlers.onStatusChange('disconnected');
      return;
    }

    this.handlers.onStatusChange(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = configuredWsUrl || `${protocol}//${window.location.host}/ws`;

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.reconnectAttempts = 0;
        this.handlers.onStatusChange('connected');
      };

      socket.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as ServerWsEvent;
          this.handlers.onEvent(parsed);
        } catch {
          // Ignore malformed non-JSON frames
        }
      };

      socket.onerror = () => {
        this.handlers.onStatusChange('error');
      };

      socket.onclose = () => {
        this.ws = null;
        if (this.manuallyClosed) {
          this.handlers.onStatusChange('disconnected');
          return;
        }
        this.scheduleReconnect();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  send(event: ClientWsEvent): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(JSON.stringify(event));
    return true;
  }

  isOpen(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  disconnect(): void {
    this.manuallyClosed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.handlers.onStatusChange('disconnected');
  }

  private scheduleReconnect(): void {
    const delayMs = Math.min(8000, 1000 * Math.pow(1.6, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.handlers.onStatusChange('reconnecting');
    this.reconnectTimer = window.setTimeout(() => {
      this.connect();
    }, delayMs);
  }
}
