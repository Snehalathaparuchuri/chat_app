import mongoose from "mongoose";

const ChatSchema = new mongoose.Schema({
  username: { type: String, required: true },   // sender’s username
  message: { type: String, required: true },    // message text
  time: { type: Date, default: Date.now }       // timestamp
});

export default mongoose.model("Chat", ChatSchema);
