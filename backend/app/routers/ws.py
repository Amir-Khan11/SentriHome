from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.notifications import notifier
from app.core.gate_controller import gate_controller

router = APIRouter(tags=["websocket"])

@router.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket):
    await notifier.connect(websocket)
    # Send initial gate status on connect
    await websocket.send_json({
        "type": "GATE_STATUS",
        "data": gate_controller.get_status()
    })
    try:
        while True:
            # Keep connection open, handle client heartbeats
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        notifier.disconnect(websocket)
    except Exception:
        notifier.disconnect(websocket)
