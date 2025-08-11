const mongoose = require('mongoose');

const userSchema= new mongoose.Schema({
    name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
    password: {
    type: String,
    required: true,
  },
    profilePicture: {
    type: String, // URL or file path
    default: '',
  },
  status: {
    type: String,
    default: 'Hey there! I am using ChatApp.',
  }, 
  isOnline: {
    type: Boolean,
    default: false,
  }, 
  socketId: {
    type: String,
    default: '',
  },
},{timestamps:true})

module.exports=mongoose.model("User",userSchema)