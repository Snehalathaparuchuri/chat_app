import React, { useEffect, useState } from "react";
import io from "socket.io-client";
import axios from "axios";

const socket = io("http://localhost:5000");

function Chat({ user }) {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);

  useEffect(() => {
    // Load chat history
    const fetchChats = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:5000/chats", {
          headers: { Authorization: token }
        });
        setChat(res.data);
      } catch (err) {
        console.error("Failed to load chats", err);
      }
    };
    fetchChats();

    // Real-time
    socket.on("receiveMessage", (data) => {
      setChat((prev) => [...prev, data]);
    });

    return () => socket.off("receiveMessage");
  }, []);

  const sendMessage = () => {
    if (message.trim()) {
      socket.emit("sendMessage", { username: user, message });
      setMessage("");
    }
  };

  const logout = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>💬 Welcome, {user}</h2>
      <button onClick={logout} style={{ marginBottom: "10px" }}>Logout</button>
      <div
        style={{
          border: "1px solid #ccc",
          height: "300px",
          overflowY: "scroll",
          padding: "10px",
        }}
      >
        {chat.map((msg, i) => (
          <p
            key={i}
            style={{
              textAlign: msg.username === user ? "right" : "left",
              color: msg.username === user ? "blue" : "black"
            }}
          >
            <strong>{msg.username}:</strong> {msg.message}
          </p>
        ))}
      </div>
      <input
        type="text"
        placeholder="Type message..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        style={{ width: "70%", padding: "10px" }}
      />
      <button
        onClick={sendMessage}
        style={{ padding: "10px 20px", marginLeft: "10px" }}
      >
        Send
      </button>
    </div>
  );
}

export default Chat;
