import React, { useEffect, useState } from 'react';

function App() {
  const [username, setUsername] = useState('');
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = connected ? 'Общий чат' : 'Вход в чат';
  }, [connected]);

  const connectToChat = (event) => {
    event.preventDefault();

    if (username.trim() === '') {
      setError('Введите имя');
      return;
    }

    setError('');
    setConnecting(true);

    const newSocket = new WebSocket(
      `ws://localhost:8000/ws/${encodeURIComponent(username.trim())}`
    );

    setSocket(newSocket);

    newSocket.onopen = () => {
      setConnected(true);
      setConnecting(false);
      setMessages([]);
    };

    newSocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setMessages((oldMessages) => [...oldMessages, data]);
    };

    newSocket.onerror = () => {
      setError('Не удалось подключиться. Проверьте, запущен ли сервер.');
      setConnecting(false);
    };

    newSocket.onclose = () => {
      setConnected(false);
      setConnecting(false);
      setSocket(null);
    };
  };

  const sendMessage = (event) => {
    event.preventDefault();

    if (messageText.trim() === '') {
      return;
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ text: messageText.trim() }));
      setMessageText('');
    }
  };

  const disconnect = () => {
    if (socket) {
      socket.close();
    }
  };

  if (!connected) {
    return (
      <div className="page">
        <div className="login">
          <h1>Чат</h1>
          <p className="subtitle">Общайтесь с другими участниками в реальном времени</p>

          <form onSubmit={connectToChat}>
            <label htmlFor="username">Ваше имя</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Например, Мага"
              maxLength="20"
            />
            <button type="submit" disabled={connecting}>
              {connecting ? 'Подключение...' : 'Войти в чат'}
            </button>
          </form>

          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="chat">
        <header className="chat-header">
          <div>
            <h1>Общий чат</h1>
            <p><span className="online-dot"></span> Вы вошли как {username}</p>
          </div>
          <button className="leave-button" onClick={disconnect}>
            Выйти
          </button>
        </header>

        <main className="messages">
          {messages.length === 0 && (
            <p className="empty-message">Пока сообщений нет. Начните общение!</p>
          )}

          {messages.map((message, index) => {
            if (message.type === 'system') {
              return (
                <div className="system-message" key={index}>
                  {message.text}
                  {message.timestamp && <span>{message.timestamp}</span>}
                </div>
              );
            }

            const myMessage = message.username === username;

            return (
              <div
                className={myMessage ? 'message my-message' : 'message'}
                key={index}
              >
                <div className="message-name">
                  {myMessage ? 'Вы' : message.username}
                </div>
                <div className="message-text">{message.text}</div>
                <div className="message-time">{message.timestamp}</div>
              </div>
            );
          })}
        </main>

        <form className="send-form" onSubmit={sendMessage}>
          <input
            type="text"
            value={messageText}
            onChange={(event) => setMessageText(event.target.value)}
            placeholder="Напишите сообщение..."
          />
          <button type="submit">Отправить</button>
        </form>
      </div>
    </div>
  );
}

export default App;
