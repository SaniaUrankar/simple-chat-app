const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.signup = async (req, res) => {
  const { name, email, password } = req.body;

  const hashed = await bcrypt.hash(password, 10);

  const user = await User.create({ name, email, password: hashed });

  res.json({ message: "User created", user });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  let user = await User.findOne({ email });
  if (!user) {
    // Create new user
    const hashed = await bcrypt.hash(password, 10);
    user = await User.create({ name: email.split('@')[0], email, password: hashed });
  } else {
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: "Password incorrect" });
  }

  const token = jwt.sign({ id: user._id }, "secret123", { expiresIn: "7d" });

  // Get all other users
  const otherUsers = await User.find({ _id: { $ne: user._id } });

  res.json({ message: "Login success", token, user, users: otherUsers });
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({}, 'name email profilePic');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching users' });
  }
};
