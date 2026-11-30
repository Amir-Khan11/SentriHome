import asyncio
import logging
from datetime import datetime, timezone
from typing import List, Optional, Set
import httpx
from fastapi import WebSocket

logger = logging.getLogger("sentrihome.notifications")

class NotificationDispatcher:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.recent_notifications: List[dict] = []
        self.max_in_memory: int = 100

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"[WS] Client connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)
        logger.info(f"[WS] Client disconnected. Total: {len(self.active_connections)}")

    async def broadcast(self, message_type: str, data: dict):
        payload = {
            "type": message_type,
            "data": data,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        
        # Store in recent memory buffer for newly connected clients
        self.recent_notifications.insert(0, payload)
        if len(self.recent_notifications) > self.max_in_memory:
            self.recent_notifications.pop()

        dead_connections = set()
        for connection in list(self.active_connections):
            try:
                await connection.send_json(payload)
            except Exception as e:
                logger.warning(f"[WS] Error sending to client: {e}")
                dead_connections.add(connection)
        
        for dead in dead_connections:
            self.active_connections.discard(dead)

    async def send_alert(
        self,
        event_type: str,
        title: str,
        message: str,
        severity: str = "info",  # info, success, warning, danger
        data: Optional[dict] = None,
        telegram_token: Optional[str] = None,
        telegram_chat_id: Optional[str] = None
    ):
        alert_data = {
            "event_type": event_type,
            "title": title,
            "message": message,
            "severity": severity,
            "extra": data or {}
        }
        # 1. In-app & Browser Desktop via WebSocket
        await self.broadcast("ALERT", alert_data)

        # 2. Optional Telegram alert if configured
        if telegram_token and telegram_chat_id:
            asyncio.create_task(
                self._send_telegram(telegram_token, telegram_chat_id, f"🚨 *{title}*\n{message}")
            )

    async def _send_telegram(self, token: str, chat_id: str, text: str):
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                await client.post(url, json={
                    "chat_id": chat_id,
                    "text": text,
                    "parse_mode": "Markdown"
                })
        except Exception as e:
            logger.warning(f"[TELEGRAM] Failed to send notification: {e}")

notifier = NotificationDispatcher()
