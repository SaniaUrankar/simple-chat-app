// server.js
const express = require("express");
const cors = require("cors");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const messageRoutes = require("./routes/messageRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();

/* ---------------------------------------------
   CORS + Private Network Handling (NEW VERSION)
---------------------------------------------- */

// Simple default CORS for development
app.use(cors({ origin: true, credentials: true }));

// Parse JSON requests
app.use(express.json());

// Generic middleware to set CORS + Private Network headers
app.use((req, res, next) => {
  const origin = req.header("Origin") || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  res.setHeader("Access-Control-Allow-Credentials", "true");

  // Private Network Access support (Chrome)
  if (req.method === "OPTIONS") {
    if (req.headers["access-control-request-private-network"]) {
      res.setHeader("Access-Control-Allow-Private-Network", "true");
    }
    return res.sendStatus(200);
  }

  next();
});

/* ---------------------------------------------
   Connect to MongoDB
---------------------------------------------- */
connectDB();

/* ---------------------------------------------
   API Routes
---------------------------------------------- */

// Auth
app.use("/api/auth", authRoutes);

// Messages
app.use("/api/messages", messageRoutes);

// Uploads
app.use("/api/upload", uploadRoutes);

// Serve uploaded images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


/*
⚠️ IMPORTANT:
You wrote this in server.js:

router.get('/group/:groupId', ...)

This MUST be moved into routes/groupRoutes.js
NOT inside server.js.

I’m leaving it here as a reminder:

// router.get("/group/:groupId", async (req, res) => {
//   try {
//     const msgs = await Message.find({ groupId: req.params.groupId }).sort({ timestamp: 1 }).lean();
//     res.json(msgs);
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// });

*/

/* ---------------------------------------------
   Socket.io Server
---------------------------------------------- */
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log("socket connected:", socket.id);

  // Join private chat rooms
  socket.on("joinRoom", ({ room }) => {
    if (room) {
      socket.join(room);
      console.log(`User joined room: ${room}`);
    }
  });

  // Handle sending messages
  socket.on("sendMessage", (msg) => {
    // Frontend provides room name for private chats
    if (msg.room) {
      io.to(msg.room).emit("receiveMessage", msg);
      return;
    }

    // Private chat → compute room
    if (msg.senderId && msg.receiverId) {
      const room = [msg.senderId, msg.receiverId].sort().join("_");
      io.to(room).emit("receiveMessage", msg);
      return;
    }

    // Default → broadcast everywhere
    io.emit("receiveMessage", msg);
  });

  socket.on("disconnect", () => {
    console.log("socket disconnected:", socket.id);
  });
});

/* ---------------------------------------------
   Start Server
---------------------------------------------- */
server.listen(5000, () => console.log("Server running on port 5000"));
