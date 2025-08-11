const mongoose=require('mongoose');

const MessageSchema= new mongoose.Schema({
    emailId: { type: String, required: true },
    roomId: { type: String, required: true },
    message: { type: String },  
    type: { type: String, enum: ['text', 'image', 'audio', 'pdf'], required: true },
    fileUrl: { type: String },           
    timestamp: { type: Date, default: Date.now },
    reactions: [
    {
      userId: String,
      emoji: String,
    }
  ],
  readBy: [String], 
},{ timestamps: true ,});

module.exports=mongoose.model('Messages',MessageSchema)