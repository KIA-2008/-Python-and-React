from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, username: str):
        await websocket.accept()
        self.active_connections[username] = websocket
        await self.broadcast_system(f"Пользователь {username} подключился")

    def disconnect(self, username: str):
        if username in self.active_connections:
            del self.active_connections[username]
            return f"Пользователь {username} отключился"
        return None

    async def broadcast_system(self, text: str):
        msg = json.dumps({
            "type": "system",
            "text": text,
            "timestamp": datetime.now().strftime("%H:%M:%S")
        })
        await self.broadcast(msg)

    async def broadcast(self, message: str):
        for connection in list(self.active_connections.values()):
            try:
                await connection.send_text(message)
            except Exception:
                pass

manager = ConnectionManager()

@app.websocket("/ws/{username}")
async def websocket_endpoint(websocket: WebSocket, username: str):
    await manager.connect(websocket, username)
    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data)
            msg = json.dumps({
                "type": "message",
                "username": username,
                "text": payload.get("text"),
                "timestamp": datetime.now().strftime("%H:%M:%S")
            })
            await manager.broadcast(msg)
    except WebSocketDisconnect:
        msg = manager.disconnect(username)
        if msg:
            await manager.broadcast_system(msg)