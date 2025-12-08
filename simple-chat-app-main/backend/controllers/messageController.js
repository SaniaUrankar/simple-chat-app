// backend/controllers/messageController.js
const Message = require('../models/Message'); // ensure your Message model exists
const User = require('../models/User'); // to populate senderName optionally (if you want)
const Conversation = require('../models/Conversation');

exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, senderId, text, attachments } = req.body;
    if (!conversationId || !senderId) return res.status(400).json({ message: 'conversationId and senderId required' });

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' });

    const msg = new Message({
      conversationId,
      senderId,
      text: text || null,
      attachments: attachments || [],
      timestamp: new Date()
    });

    const saved = await msg.save();

    // Update conversation lastMessage
    conversation.lastMessage = saved._id;
    conversation.updatedAt = new Date();
    await conversation.save();

    // Populate sender for response
    await saved.populate('senderId', 'name avatarUrl');

    res.status(201).json(saved);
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

    // Find conversation
    const conversation = await Conversation.findOne({
      participants: { $all: [myId, otherId], $size: 2 },
      type: 'private'
    });

    let msgs;
    if (conversation) {
      msgs = await Message.find({ conversationId: conversation._id }).sort({ timestamp: 1 }).lean();
    } else {
      // Fallback for old messages
      msgs = await Message.find({
        $or: [
          { senderId: myId, receiverId: otherId },
          { senderId: otherId, receiverId: myId }
        ]
      }).sort({ timestamp: 1 }).lean();
    }

    res.json(msgs);
  } catch (err) {
    console.error('getPrivateMessages error', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getContacts = async (req, res) => {
  const userId = req.params.userId;
  try {
    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name email avatarUrl status')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    const contacts = conversations.map(conv => {
      const otherParticipant = conv.participants.find(p => p._id.toString() !== userId);
      return {
        _id: otherParticipant._id,
        name: otherParticipant.name,
        email: otherParticipant.email,
        avatarUrl: otherParticipant.avatarUrl,
        status: otherParticipant.status,
        lastMessage: conv.lastMessage
      };
    });

    res.json(contacts);
  } catch (err) {
    console.error('getContacts error', err);
    res.status(500).json({ message: 'Error fetching contacts' });
  }
};

exports.getOrCreateConversation = async (req, res) => {
  const { userId1, userId2 } = req.params;
  try {
    let conversation = await Conversation.findOne({
      participants: { $all: [userId1, userId2], $size: 2 }
    });

    if (!conversation) {
      conversation = new Conversation({
        participants: [userId1, userId2]
      });
      await conversation.save();
    }

    res.json(conversation);
  } catch (err) {
    console.error('getOrCreateConversation error', err);
    res.status(500).json({ message: 'Error getting conversation' });
  }
};

exports.createGroupConversation = async (req, res) => {
  const { groupName, participants, createdBy } = req.body;
  try {
    const conversation = new Conversation({
      type: 'group',
      participants,
      groupName,
      createdBy
    });
    await conversation.save();
    res.status(201).json(conversation);
  } catch (err) {
    console.error('createGroupConversation error', err);
    res.status(500).json({ message: 'Error creating group conversation' });
  }
};

exports.getConversations = async (req, res) => {
  const { userId } = req.params;
  try {
    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name email avatarUrl status')
      .populate('lastMessage')
      .populate('createdBy', 'name')
      .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (err) {
    console.error('getConversations error', err);
    res.status(500).json({ message: 'Error fetching conversations' });
  }
};

exports.getMessages = async (req, res) => {
  const { conversationId } = req.params;
  try {
    const messages = await Message.find({ conversationId })
      .populate('senderId', 'name avatarUrl')
      .sort({ timestamp: 1 });
    res.json(messages);
  } catch (err) {
    console.error('getMessages error', err);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};



