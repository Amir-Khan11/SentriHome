import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
  const [gateState, setGateState] = useState({
    state: 'LOCKED',
    reason: 'Connecting...',
    remaining_seconds: 0,
    auto_relock_in: 0,
    last_trigger_by: null,
  });
  const [alerts, setAlerts] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimeout = useRef(null);
  const pingInterval = useRef(null);

  // Request browser desktop notification permission on user load
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const triggerDesktopNotification = (title, body, severity = 'info') => {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`SentriHome: ${title}`, {
          body: body,
          icon: '/favicon.ico',
        });
      } catch (e) {
        console.warn('Desktop notification failed:', e);
      }
    }
  };

  const clearTimers = () => {
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
      reconnectTimeout.current = null;
    }
    if (pingInterval.current) {
      clearInterval(pingInterval.current);
      pingInterval.current = null;
    }
  };

  const connectWebSocket = () => {
    clearTimers();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/api/ws`;

    try {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.close();
      }

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Keep connection alive with periodic heartbeats every 25s
        pingInterval.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send('ping');
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          if (event.data === 'pong') return;
          const message = JSON.parse(event.data);
          if (message.type === 'GATE_STATUS') {
            setGateState(message.data);
          } else if (message.type === 'ALERT') {
            const alert = message.data;
            const alertItem = {
              id: Date.now() + Math.random(),
              ...alert,
              timestamp: message.timestamp || new Date().toISOString(),
            };
            setAlerts((prev) => [alertItem, ...prev.slice(0, 49)]);
            triggerDesktopNotification(alert.title, alert.message, alert.severity);
          }
        } catch (e) {
          console.warn('Error processing WS message:', e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        if (pingInterval.current) {
          clearInterval(pingInterval.current);
          pingInterval.current = null;
        }
        if (!reconnectTimeout.current) {
          reconnectTimeout.current = setTimeout(connectWebSocket, 3000);
        }
      };

      ws.onerror = () => {
        setIsConnected(false);
        ws.close();
      };
    } catch (err) {
      setIsConnected(false);
      if (!reconnectTimeout.current) {
        reconnectTimeout.current = setTimeout(connectWebSocket, 3000);
      }
    }
  };

  useEffect(() => {
    connectWebSocket();
    return () => {
      clearTimers();
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.close();
      }
    };
  }, []);

  const removeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const clearAllAlerts = () => {
    setAlerts([]);
  };

  return (
    <WebSocketContext.Provider
      value={{
        gateState,
        setGateState,
        alerts,
        isConnected,
        removeAlert,
        clearAllAlerts,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};
