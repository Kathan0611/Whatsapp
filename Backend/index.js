const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const connectDB = require('./db/database');
const Message = require('./model/Message-Schema');
const router = require('./controller/message');
const multer=require('multer')
const path=require('path');
const fs=require('fs')

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/messages', router);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  maxHttpBufferSize: 10e8,
});


const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Upload to uploads folder
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDFs are allowed!'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
});



io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // JOIN ROOM
  socket.on("join-room", async ({ emailId, roomId }) => {
    try {
      socket.join(roomId);
      const previousMessages = await Message.find({ roomId }).sort({ timestamp: 1 });
      socket.emit("old-messages", previousMessages);
    } catch (error) {
      console.log(error);
    }

    socket.emit("joined-room", {
      message: `Welcome ${emailId}! You have joined room ${roomId}`,
    });

    socket.to(roomId).emit("user-joined", { emailId });

    socket.on("typing", ({ emailId, roomId }) => {
      socket.to(roomId).emit("typing", { emailId });
    });
  });

  // SEND MESSAGE
  socket.on("send-message", async ({ roomId, emailId, message }) => {
    const newMessage= await Message.create({
      emailId,
      roomId,
      message,
      type: 'text',
      timestamp: new Date(),
    });

    io.to(roomId).emit("receive-message",newMessage);
  });

  // SEND IMAGE
  socket.on("send-image", async ({ roomId, imageBuffer, fileType, emailId }) => {
    try {
      const buffer = Buffer.from(imageBuffer?.data || imageBuffer);
      const fileBase64 = buffer.toString("base64");
      const fileUrl = `data:${fileType};base64,${fileBase64}`;

      const newImage=await Message.create({
        emailId,
        roomId,
        type: 'image',
        fileUrl,
        fileType,
        timestamp: new Date(),
      });

      io.to(roomId).emit("receive-image", {
        imageBuffer,
        fileType,
        emailId,
        roomId,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.log(err.message);
    }
  });

  // SEND FILE (PDF)
 socket.on("send-file", async ({ fileBuffer, fileType, email, roomId }) => {
    try {
     
     const uploadDir = path.join(__dirname, 'uploads/pdfs');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
        const timestamp = Date.now();
        const fileName = `${timestamp}.pdf`;
        const filePath = path.join(uploadDir, fileName);
      
        fs.writeFileSync(filePath, Buffer.from(fileBuffer));

        const fileUrl = `http://localhost:8000/uploads/pdfs/${fileName}`;

         const newMessage = await Message.create({
           emailId: email,
           roomId,
           type: 'pdf',
           fileUrl,
           fileType,  
           timestamp: new Date(),
      });

      console.log(newMessage)

      io.to(roomId).emit('receive-file', {
         fileUrl,
        fileType: "pdf",
        email
      });
    } catch (err) {
      console.log(err);
    }
  });

   socket.on("react-message", async ({messageId, emailId, emoji }) => {
    try{
      
      const message = await Message.findById(messageId);
      if (!message) return;

      const existingReactionIndex = message.reactions.findIndex(
      (r) => r.userId === emailId
      );
      console.log(existingReactionIndex,"gg")
      if (existingReactionIndex !== -1) {
          message.reactions[existingReactionIndex].emoji = emoji;
        //  message.reactions.push({ userId: emailId, emoji });
          
      } else {
          message.reactions.push({ userId: emailId, emoji });
      }
  
      await message.save();
      io.to(message.roomId).emit("message-reacted", { messageId, emoji ,emailId});
      
    }
    catch(error){
         console.error("Error reacting to message:", error);
    }
  });

  // SEND AUDIO
  socket.on("send-audio", async ({ emailId, roomId, message, audio }) => {
    await Message.create({
      emailId,
      roomId,
      type: 'audio',
      message: message || '',
      fileUrl: audio,
      timestamp: new Date(),
    });

    io.to(roomId).emit("receive-message", {
      emailId,
      message,
      audio: audio || null,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });

});


connectDB().then(() => {
  server.listen(8000, () => {
    console.log("Socket server running on port 8000");
  });
}).catch((err) => console.log(err.message));
