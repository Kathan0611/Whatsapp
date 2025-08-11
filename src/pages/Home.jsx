import { useEffect, useState, useRef } from "react";
import { useSocket } from "../providers/Socket";
import "./Home.css";
import { MdSend } from "react-icons/md";
import { IoIosAttach } from "react-icons/io";
import { FaCamera } from "react-icons/fa";
import { TfiGallery } from "react-icons/tfi";
import { IoDocumentSharp } from "react-icons/io5";
import { MdKeyboardVoice } from "react-icons/md";
import { RiVoiceprintLine } from "react-icons/ri";
import WaveSurfer from "wavesurfer.js";
import EmojiPicker from 'emoji-picker-react';

const Home = () => {
  const socket = useSocket();
  const [email, setEmail] = useState("");
  const [roomId, setRoomId] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [joined, setJoined] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [showAttachOptions, setShowAttachOptions] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioURL, setAudioURL] = useState("");
  const [selectfile,setSelectfile]=useState(null);
  const [showPreview,setShowPreview]=useState(false);
  const [zoom, setZoom] = useState(1);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReactions, setShowReactions] = useState(null);
  

  
  const intervalRef = useRef(null);
  const waveformRef = useRef(null);
  const wavesurferRef = useRef(null);
  const chunksRef = useRef([]);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const fileInputRef = useRef(null);
  const generalFileInputRef = useRef(null);
  const messageFileInputRef=useRef(null);
  
  const toggleZoom = (e) => {
     e.stopPropagation();
    setZoom((prev) => !prev);
  };

  // const [previewImage, setPreviewImage] = useState(null);

  const toggleAttachOptions = () => {
    console.log("hellow")
    setShowAttachOptions(!showAttachOptions);
  };

  const handleJoinRoom = (roomId) => {
    if (socket && email && roomId) {
      socket.emit("join-room", { emailId: email, roomId });
      setJoined(true);
    }
  };


  const handleGalleryClick = () => fileInputRef.current?.click();
  const handlepdf = () => generalFileInputRef.current?.click();

  const handlePdfClick = (e) => {
  const file = e?.target?.files[0];
  if (!file || !(file instanceof Blob)) {
    console.error("Invalid or missing file");
    return;
  }

  const reader = new FileReader();

  reader.onloadend = () => {
    const arrayBuffer = reader.result;
    const uint8Array = new Uint8Array(arrayBuffer);

    socket.emit("send-file", {
      roomId,
      fileBuffer: uint8Array,
      fileType: file.type,
      email,
    });
  };

  reader.readAsArrayBuffer(file);
  e.target.value = null;
};


  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const arrayBuffer = reader.result;
      const blob = new Blob([new Uint8Array(arrayBuffer)], { type: file.type });
      const imageUrl = URL.createObjectURL(blob);

      // 1. Show in sender UI immediately
      setMessages((prev) => [
        ...prev,
        {
          roomId,
          type: "image",
          imageUrl,
          fileBuffer: arrayBuffer,
          emailId: email,
        },
      ]);

    
      // 2. Send to server
      socket.emit("send-image", {
        roomId,
        imageBuffer: arrayBuffer,
        fileType: file.type,
        emailId: email,
      });
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSendMessage = () => {
    setShowEmojiPicker(false)
    setShowAttachOptions(false)
    if (socket && message) {
      socket.emit("send-message", {
        emailId: email,
        roomId,
        message,
      });
      setMessage(""); // clear input
    }
    
  };

  const handleTyping = () => {
    console.log("Typing...");
    socket.emit("typing", { emailId: email, roomId });
    console.log("typing user exist");
  };

  const handleEmojiClick = (emojiData, event) => {
   setMessage(prev => prev + emojiData.emoji); 
   
  };

   const handlePreview=(file)=>{
       setSelectfile(file);
       setShowPreview(true);
       setZoom(false);
   }

   const handleBack = (e) => {
    e.stopPropagation();
    setSelectfile(null);
    setZoom(false);
  };

  

  

  let typingTimer;

    useEffect(() => {
    if (!socket) return;

    const handleConnect = () => {
      console.log("Connected with ID:", socket.id);
    };

    const handleJoinedRoom = (data) => {
      console.log("Server response:", data);
    };

    const handleReceiveMessage = (data) => {
      setMessages((prev) => [...prev, data]);
    };

    const handleTypingStatus = (data) => {
    if (data.emailId !== email) {
      setTypingUser(`${data.emailId} is typing...`);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => {
        setTypingUser("");
      }, 2000);
    }
  };

    const handleReceiveImage = ({ imageBuffer, fileType, emailId, roomId: receivedRoomId }) => {
      if (receivedRoomId !== roomId) return;
      if (emailId === email) return;

      const uint8Array = new Uint8Array(imageBuffer);
      const blob = new Blob([uint8Array], { type: fileType });
      const imageUrl = URL.createObjectURL(blob);

      setMessages((prev) => [
        ...prev,
        {
          roomId: receivedRoomId,
          type: "image",
          imageUrl,
          sender: "other",
          emailId,
        },
      ]);
    };

    const handleReceiveFile = ({ fileUrl, fileType, email: fileSender }) => {

      const type = fileType.includes("pdf")
        ? "pdf"
        : "other";

      setMessages((prev) => [
        ...prev,
        {
          type,
          fileUrl,
          sender: "other",
          emailId: fileSender,
        },
      ]);
    };

   

 const handleOldMessages = (previousMessages) => {
  
  const formattedMessages = previousMessages.map((msg) => {
   
    
    const isSelf = msg.emailId === email;

    if (msg.type === "text") {
      return {
        ...msg,
        sender: isSelf ? "self" : "other",
      };
    }

    if (msg.type === "image") {
      return {
        ...msg,
        imageUrl: msg.fileUrl, // use this in your <img src={msg.imageUrl} />
        sender: isSelf ? "self" : "other",
      };
    }

    if (msg.type === "audio") {
      return {
        ...msg,
        audio: msg.fileUrl, // use this in your <audio src={msg.audio} />
        sender: isSelf ? "self" : "other",
      };
    }

 if (msg.type === "pdf") {
      return {
        ...msg,
        fileUrl: msg.fileUrl, // iframe uses fileUrl
        sender: isSelf ? "self" : "other",
      };
    }
    return msg;
  });

  setMessages(formattedMessages);
};

const handleReactMessages = ({ messageId, emoji, emailId }) => {
  setMessages((prevMessages) =>
    prevMessages.map((msg) => {
      if (msg._id === messageId) {
        const reactions = msg.reactions || [];
        const existingIndex = reactions.findIndex((r) => r.userId === emailId);

        let updatedReactions;

        if (existingIndex !== -1) {
        
          if (reactions[existingIndex].emoji === emoji) {
            // ✅ Same emoji clicked again —> REMOVE reaction
            updatedReactions = reactions.filter((r) => r.userId !== emailId);
          } else {
            // ✅ Different emoji clicked —> UPDATE reaction
            updatedReactions = [...reactions];
            updatedReactions[existingIndex].emoji = emoji;
          }
        } else {
          // ✅ No previous reaction —> ADD reaction
          updatedReactions = [...reactions, { userId: emailId, emoji }];
        }

        return { ...msg, reactions: updatedReactions };
      }
      return msg;
    })
  );
};


    socket.on("connect", handleConnect);
    socket.on("joined-room", handleJoinedRoom);
    socket.on("receive-message", handleReceiveMessage);
    socket.on("typing", handleTypingStatus);
    socket.on("receive-image", handleReceiveImage);
    socket.on("receive-file", handleReceiveFile);
    socket.on("old-messages", handleOldMessages);
    socket.on("message-reacted",handleReactMessages);
    
    return () => {
      socket.off("connect", handleConnect);
      socket.off("joined-room", handleJoinedRoom);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("typing", handleTypingStatus);
      socket.off("receive-image", handleReceiveImage);
      socket.off("receive-file", handleReceiveFile);
      socket.off("old-messages", handleOldMessages);
      socket.off('message-reacted',handleReactMessages);
    };
  }, [socket, roomId, email]);


  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const recorder = new MediaRecorder(stream);
    setMediaRecorder(recorder);
    let chunks = [];
    chunksRef.current = [];

    recorder.ondataavailable = (e) => {
      chunks.push(e.data);
      chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "audio/webm" });
      const reader = new FileReader();

      const url = URL.createObjectURL(blob);
      setAudioURL(url);
      setRecordingTime(0);

      reader.onloadend = () => {
        const base64Audio = reader.result;
        if (socket) {
          socket.emit("send-audio", {
            emailId: email,
            roomId,
            message: "",
            audio: base64Audio, // new audio field
          });
        }
      };
      reader.readAsDataURL(blob);
    };

    recorder.start();
    setIsRecording(true);

    // Timer
    intervalRef.current = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);
  };
  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach((track) => track.stop());
      clearInterval(intervalRef.current);
      setIsRecording(false);
    }
  };




  return (
    <div className="homepage-container">
      {!joined ? (
        <div className="input-container">
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="Enter your email"
          />
          <input
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            type="text"
            placeholder="Enter Room code"
          />

          <button onClick={()=>handleJoinRoom(roomId)}>Enter the Room</button>
        </div>
      ) : (
        <div className="chat-container">
          <div className="messages-box" onClick={()=>{setShowEmojiPicker(false); setShowAttachOptions(false);}}>
            {messages.map((msg, idx) => {
              console.log(msg)
              const isSender = msg.emailId === email;
              const reactionCounts = msg.reactions?.reduce((acc, r) => {
                 acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                 return acc;
                 }, {}) || {};

              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    flexDirection:"column",
                    justifyContent: isSender ? "flex-end" : "flex-start",
                    padding: "5px -5px",
                    marginLeft: isSender ? "50px" : "0",
                    alignItems: isSender ? "flex-end" : "flex-start"
                  }}
                  className={`message-bubble ${msg.isSender ? "sender" : "receiver"
                    }`}
                    
                >
                  <div
                    style={{
                      backgroundColor: isSender ? "#dcf8c6" : "#f1f0f0",
                      borderRadius: "10px",
                      padding: "8px 12px",
                      maxWidth: "70%",
                      textAlign: "left",
                     
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setShowReactions(idx);
                    }}
                  >
                    <strong>{msg.emailId}:</strong>{" "}
                    {msg.message ? (
                    <> {msg.message} 
                      {msg.reaction && (
                      <div style={{ fontSize: "16px", marginTop: "4px" }}>
                        {msg.reaction}
                      </div>
                    )}
                    </>
                    ) : msg.audio ? (
                    <>
                    <audio controls src={msg.audio} />
                    <div>
                    <a href={msg.audio} download={`audio_${idx}.webm`}>
                    <button>Download</button>
                    </a>
                   </div>
                   </>
                    ) : msg?.type === "image" ? (
                      <>
                      <img
                        key={idx}
                        src={msg.imageUrl}
                        alt="sent"
                        width={200}
                        height={200}
                      />
      <div>
      <a href={msg.imageUrl} download={`image_${idx}.jpg`}>
        <button>Download</button>
      </a>
      <button onClick={()=>handlePreview({url:msg.imageUrl,type:'image/jpeg'})}>View</button>
     </div>
</>) : msg.type === "pdf" ? (
  <>
     <iframe
        key={`pdf-${idx}`}
        src={msg.fileUrl}
        title="PDF File"
        width="100%"
        height="250px"
        style={{ border: "1px solid #ccc" }}
        ></iframe>
        <div>
       <a href={msg.fileUrl} download={`file_${idx}.pdf`}>
        <button>Download</button>
       </a>
        <button onClick={() => handlePreview({ url: msg.fileUrl, type: 'application/pdf' })}>View</button>
    </div>
      </>) : null}
      </div >
         {Object.keys(reactionCounts).length > 0 && (
          <div
            style={{
              marginTop:"-29px",
            }}
          >
            {Object.entries(reactionCounts).map(([emoji, count]) => (
              <span key={emoji}>
                {emoji} {count > 1 ? count : ""}
              </span>
            ))}
          </div>
        )}

        {showReactions === idx && (
  <div className="reaction-picker">
    {["👍", "❤️", "😂", "😮", "😢", "👏"].map((emoji) => (
      <span
        key={emoji}
        style={{ fontSize: "20px", cursor: "pointer", margin: "0 5px" }}
        onClick={() => {
          socket.emit("react-message", {
            messageId: msg._id, 
            emailId: email,
            emoji,
          });
          
          setShowReactions(null);
        }}
      >
        {emoji}
      </span>
    ))}
  </div>
 )}
  </div>
  );
})}
          </div>
          {typingUser && (
            <div style={{ fontStyle: "italic", padding: "5px", color: "#666" }}>
              {typingUser}
            </div>
          )}
          {showPreview &&  selectfile && (
            <div className="media-modal" onClick={()=>{setZoom(false);}}>
              {!zoom && (
              <button className="back-button" onClick={handleBack}>Back</button>
              )}
              {selectfile.type.includes('image') && (   
               <img src={selectfile.url} alt="Preview" className={`preview-image ${zoom ? "zoomed" : ""}`}  onClick={toggleZoom}/>
              )}
              {
                 selectfile.type.includes('audio') && (
                  <audio controls src={selectfile.url} alt="Preview" className={`preview-audio`}/>
                )
              }
              {
                selectfile.type.includes('pdf') && (
                <div className={`pdf-wrapper ${zoom ? "zoomed" : ""}`}>
                  <iframe src={selectfile.url} alt="Preview" className={`preview-pdf`}/>
                </div>
                )
              }
              </div>
          )}


    {showEmojiPicker && (
    <div>
      <EmojiPicker onEmojiClick={handleEmojiClick} />
    </div>
  )}



          <div className="chat-input">
            <div className="input-wrapper">
              <input
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  handleTyping();
                }}
                placeholder="Type your message"
              />
              <IoIosAttach className="input-icon" onClick={toggleAttachOptions} />
              {showAttachOptions && (
                <div className="attach-options">
                  <div className="option" onClick={() => alert("Camera clicked")}>
                    <FaCamera />
                  </div>
                  <div className="option" onClick={handleGalleryClick}>
                    <TfiGallery />
                  </div>
                  <div className="option" onClick={handlepdf}>
                    <IoDocumentSharp />
                  </div>
                  <div className="option" onClick={() => {setShowEmojiPicker(prev => !prev); toggleAttachOptions()}}>
                   😊</div>
                </div>
              )}
            </div>

            <button
              onClick={
                message.trim()
                  ? handleSendMessage
                  : isRecording
                    ? stopRecording
                    : startRecording
              }
            >
              {message.trim() !== "" ? (
                <MdSend size={22} />
              ) : isRecording ? (
                <span style={{ color: "red" }}>
                  <RiVoiceprintLine />
                </span>
              ) : (
                <MdKeyboardVoice size={22} />
              )}
            </button>

            {isRecording && (
              <p style={{ marginTop: "10px", color: "red" }}>
                Recording: {recordingTime}s
              </p>
            )}
          </div>
        </div>
      )}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleImageUpload}
      />
      <input
        type="file"
        ref={generalFileInputRef}
        accept="application/pdf,image/*,audio/*"
        style={{ display: "none" }}
        onChange={handlePdfClick}
      />
    </div>
  );
}
export default Home;

