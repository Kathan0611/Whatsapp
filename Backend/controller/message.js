const express = require('express');
const router = express.Router();
const Message = require('../model/Message-Schema');
const upload = require('../middleware/upload');

router.get('/:roomId',async(req,res)=> {
       const { roomId } = req.params;
      try{
           const messages = await Message.find({ roomId }).sort({ createdAt: 1 });
           return res.json(messages);
      }
      catch(err){
        res.status(500).json({
            error:err.message
        })
      }
})

router.post('/upload/pdf',upload.single('file'),async(req,res)=>{
  try{
       const { emailId, roomId } = req.body;

       const filePath = `http://localhost:8000/uploads/pdfs/${req.file.filename}`;

       const newMsg = await Message.create({
         emailId,
         roomId,
         type: 'pdf',
         fileUrl: filePath,
         fileType: req.file.mimetype,
         timestamp: new Date(),
      });
     res.status(200).json({ message: 'PDF uploaded successfully', fileUrl });
  }
  catch(err){
    return res.status(500).json({
       error:"Upload failed"
    })
  }
})

 router.post('/react-message',async(req,res)=>{
      const { messageId, userId, emoji } = req.body;

      await Message.findByIdAndUpdate(messageId,{
        $pull:{reactions:{userId}}
      })
      
      const emojiMessage=await Message.findByIdAndUpdate(messageId,{
        $push:{reactions:{userId,emoji}}
      })

      const updatedMsg = await Message.findById(messageId);
      io.to(updatedMsg.roomId).emit('message-reacted', updatedMsg);
      
      return res.status(200).json({
         emojiMessage
      })
})

router.post('/mark-read', async (req, res) => {
  const { messageId, userId } = req.body;

  await Message.findByIdAndUpdate(messageId, {
    $addToSet: { readBy: userId } // prevent duplicates
  });

  const updatedMsg = await Message.findById(messageId);
  io.to(updatedMsg.roomId).emit('message-read', updatedMsg);

  res.sendStatus(200);
});

module.exports=router;
