const mongoose = require("mongoose");

const connectDB=async()=>{
    try{
       await mongoose.connect('mongodb://127.0.0.1:27017/chat-app')
    }
    catch(err){
         console.error(err.message);
    }
}

module.exports=connectDB;