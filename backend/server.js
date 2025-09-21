import express from "express";
import http from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

import User from "./models/User.js";
import Chat from "./models/Chat.js";

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// ----------------- MongoDB Connection -----------------
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("✅ MongoDB Connected"))
.catch(err => console.error("❌ MongoDB Error:", err));

// ----------------- JWT Middleware -----------------
function authMiddleware(req, res, next) {
  const token = req.headers["authorization"];
  if (!token)
    return res.status(401).json({ msg: "No token, authorization denied" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ msg: "Invalid token" });
  }
}

// ----------------- Routes -----------------

// Health check
app.get("/", (req, res) => {
  res.send("🚀 Chat backend is running!");
});

// Register
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    const existingUser = await User.findOne({ username });
    if (existingUser)
      return res.status(400).json({ msg: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();

    res.json({ msg: "✅ User registered successfully" });
  } catch (err) {
    res.status(500).json({ msg: "Server error", error: err.message });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ msg: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "1h" }
    );

    res.json({ token, username: user.username });
  } catch (err) {
    res.status(500).json({ msg: "Server error", error: err.message });
  }
});

// Fetch chats (requires JWT)
app.get("/chats", authMiddleware, async (req, res) => {
  try {
    const chats = await Chat.find().sort({ time: 1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching chats" });
  }
});

// ----------------- Test Routes (for checking DB) -----------------

// Get all users (no auth, for testing)
app.get("/users", async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching users", error: err.message });
  }
});

// Get all chats (no auth, for testing)
app.get("/chats-test", async (req, res) => {
  try {
    const chats = await Chat.find().sort({ time: 1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching chats", error: err.message });
  }
});

// ----------------- Socket.io -----------------
io.on("connection", (socket) => {
  console.log("🔗 New user connected");

  socket.on("sendMessage", async (data) => {
    try {
      const chat = new Chat(data);
      await chat.save();
      io.emit("receiveMessage", data);
    } catch (err) {
      console.error("❌ Error saving chat:", err.message);
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected");
  });
});

// ----------------- Server -----------------
const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
  console.log(`🚀 Server running on port ${PORT}`)
);
