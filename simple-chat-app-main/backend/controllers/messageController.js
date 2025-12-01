// backend/controllers/messageController.js
const Message = require('../models/Message'); // ensure your Message model exists
const User = require('../models/User'); // to populate senderName optionally (if you want)

exports.sendMessage = async (req, res) => {
  try {
    const { senderId, receiverId, groupId, text, fileUrl, fileName } = req.body;
    if (!senderId) return res.status(400).json({ message: 'senderId required' });

    const msg = new Message({
      senderId,
      receiverId: receiverId || null,
      groupId: groupId || null,
      text: text || null,
      fileUrl: fileUrl || null,
      fileName: fileName || null,
      timestamp: new Date()
    });

    const saved = await msg.save();

    // Optionally add senderName to returned object
    let result = saved.toObject();
    try {
      const user = await User.findById(saved.senderId).lean();
      if (user) result.senderName = user.name;
    } catch (e) { /* ignore */ }

    res.status(201).json(result);
  } catch (err) {
    console.error('sendMessage error', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getPrivateMessages = async (req, res) => {
  try {
    const { from, to } = req.params; // earlier route used /messages/:myId/:otherId
    const myId = from || req.params.myId;
    const otherId = to || req.params.otherId;

    if (!myId || !otherId) return res.status(400).json([]);

    const msgs = await Message.find({
      $or: [
        { senderId: myId, receiverId: otherId },
        { senderId: otherId, receiverId: myId }
      ]
    }).sort({ timestamp: 1 }).lean();

    res.json(msgs);
  } catch (err) {
    console.error('getPrivateMessages error', err);
    res.status(500).json({ message: 'Server error' });
  }
};

