import { useEffect, useState, useRef } from "react";
import { authorizedAxios } from "../../axios";
import { useAuth } from "../../context";
import { formatTime } from "../../utils/timeUtils";
import { isVoiceMessage } from "../../utils/fileUtils";
import { io, Socket } from "socket.io-client";
import { VoiceMessage } from "./VoiceMessage";
import { VoiceRecorder } from "./VoiceRecorder";

export type Message = {
    id: number | string;
    content: string;
    created_at: string;
    sender_id: number | string;
    sender_name: string;
    file_url: string | null;
}

export const ChatContent = ({ selectedChat, conversationData, onConversationCreated }: { selectedChat: number | null, conversationData?: any, onConversationCreated?: (conversationId: number) => void }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [message, setMessage] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState<boolean>(false);
    const [isRecording, setIsRecording] = useState<boolean>(false);
    const { user } = useAuth();
    const socketRef = useRef<Socket | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchChat = async () => {
        if (!selectedChat || selectedChat === -1) {
            // For new conversations, set empty messages and stop loading
            setMessages([]);
            setIsLoading(false);
            return;
        }
        try {
            setIsLoading(true);
            setError("");
            const response = await authorizedAxios.get(`${import.meta.env.VITE_API_URL}/messages/${selectedChat}`);
            setMessages(response.data.messages || []);
        } catch (error: any) {
            console.error("Failed to fetch messages:", error);
            setError("Failed to load messages. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    // Initialize Socket.IO connection
    useEffect(() => {
        if (!socketRef.current) {
            socketRef.current = io("http://localhost:3000", {
                transports: ["websocket"],
            });

            // Handle connection events
            socketRef.current.on("connect", () => {
                // console.log("🔌 Connected to Socket.IO server");
            });

            socketRef.current.on("disconnect", () => {
                // console.log("🔌 Disconnected from Socket.IO server");
            });

            socketRef.current.on("connect_error", (error) => {
                // console.error("🔌 Socket.IO connection error:", error);
            });
        }

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, []);

    // Join room when selectedChat changes
    useEffect(() => {
        if (socketRef.current && selectedChat && selectedChat !== -1 && user?.id) {
          const joinRoomData = {
            conversationId: selectedChat,
            userId: user.id,
          };
      
          console.log("🚪 Joining room:", joinRoomData);
          socketRef.current.emit("joinRoom", joinRoomData);
      
          const handleJoinRoom = (response: any) => {
            console.log("✅ Joined room response:", response);
          };
      
          const handleNewMessage = (response: any) => {
            console.log("✅ new message", response);
            // Only refetch if the event belongs to current chat
              fetchChat();
            
          };
      
          socketRef.current.on("joinRoom", handleJoinRoom);
          socketRef.current.on("newMessage", handleNewMessage);
      
          // 🔴 Cleanup: remove listeners when chat changes
          return () => {
            socketRef.current?.off("joinRoom", handleJoinRoom);
            socketRef.current?.off("newMessage", handleNewMessage);
          };
        }
      }, [selectedChat, user?.id]);
    useEffect(() => {
        fetchChat();
    }, [selectedChat]);

    // Scroll to bottom when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);


   async function handleSendMessage(message: string) {
        if (!message.trim() && !selectedFile) return;

        // Check if this is an AI agent conversation
        const isAIAgent = conversationData?.other_user_id === Number(import.meta.env.VITE_AI_AGENT_ID);
        console.log("🚀 conversationData", conversationData, import.meta.env.VITE_AI_AGENT_ID);
        
        // For AI agent, only allow voice files
        if (isAIAgent && selectedFile && !isVoiceMessage(selectedFile.name)) {
            setError("AI agent only accepts voice messages. Please select an audio file.");
            return;
        }

        try {
            setIsUploading(true);
            
            if (isAIAgent) {
                // Handle AI agent conversation
                await handleAIAgentMessage(message);
            } else {
                // Handle regular conversation
                await handleRegularMessage(message);
            }
        } catch (error: any) {
            console.error("Failed to send message:", error);
            setError("Failed to send message. Please try again.");
        } finally {
            setIsUploading(false);
        }
    }

    async function handleAIAgentMessage(message: string) {
        // Create FormData for AI agent
        const formData = new FormData();
        formData.append('message', message);
        formData.append('recipientId', Number(import.meta.env.VITE_AI_AGENT_ID).toString());
        
        // Add file if selected (only voice files allowed)
        if (selectedFile) {
            formData.append('file', selectedFile);
        }

        // Clear form immediately
        setMessage("");
        setSelectedFile(null);

        // Send to AI agent endpoint
        const response = await authorizedAxios.post(`${import.meta.env.VITE_API_URL}/ai-agent/chat`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        console.log("🚀 response", response);

        // Reload the page to fetch fresh messages from the server
        window.location.reload();
    }

    async function handleRegularMessage(message: string) {
        // Create FormData for regular conversation
        const formData = new FormData();
        formData.append('content', message);
        
        // Add file if selected
        if (selectedFile) {
            formData.append('file', selectedFile);
        }
        
        if (selectedChat && selectedChat !== -1) {
            // If we have a conversation ID, use it
            formData.append('conversationId', selectedChat.toString());
        } else if (conversationData?.other_user_id) {
            // If no conversation ID but we have recipientId, use that
            formData.append('recipientId', conversationData.other_user_id.toString());
        }
        
        const response = await authorizedAxios.post(`${import.meta.env.VITE_API_URL}/messages`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        
        // Call onConversationCreated if we got a new conversation ID
        if (response.data.conversationId) {
            onConversationCreated?.(response.data.conversationId);
        }
        
        socketRef.current?.emit("sendMessage", response.data);
        
        // Clear form
        setMessage("");
        setSelectedFile(null);
        
        // Add the new message to the local state
        fetchChat();
    }


    const isCurrentUser = (senderId: number | string) => {
        return user?.id === senderId
    };

    const handleVoiceRecordingComplete = (audioBlob: Blob) => {
        // Determine file extension based on MIME type
        let extension = 'webm';
        if (audioBlob.type.includes('mp4')) {
            extension = 'mp4';
        } else if (audioBlob.type.includes('wav')) {
            extension = 'wav';
        } else if (audioBlob.type.includes('ogg')) {
            extension = 'ogg';
        }
        
        // Convert blob to proper File object with correct MIME type and extension
        const audioFile = new File([audioBlob], `voice-${Date.now()}.${extension}`, { 
            type: audioBlob.type,
            lastModified: Date.now()
        });
        setSelectedFile(audioFile);
        setIsRecording(false);
    };

    const handleVoiceRecordingCancel = () => {
        setIsRecording(false);
    };

    if (isLoading) {
        return (
            <div className="flex-1 bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                    <p className="text-gray-500">Loading messages...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex-1 bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-red-500 mb-2">
                        <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                    </div>
                    <p className="text-red-600 text-sm mb-2">{error}</p>
                    <button 
                        onClick={() => window.location.reload()} 
                        className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 bg-gray-50 flex flex-col relative">
            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto p-4 pb-32">
                {messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center text-gray-500">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            </div>
                            <p className="text-sm">No messages yet</p>
                            <p className="text-xs text-gray-400 mt-1">Start the conversation!</p>
                        </div>
                    </div>
                ) : (messages.map((message) => {
                    const fromCurrentUser = isCurrentUser(message.sender_id);
                  
                    return (
                      <div key={message.id} className={`flex ${fromCurrentUser ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-xs lg:max-w-md ${fromCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                          {/* Avatar */}
                          <div className={`flex-shrink-0 ${fromCurrentUser ? 'ml-3' : 'mr-3'}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
                              fromCurrentUser ? 'bg-blue-500' : 'bg-gray-500'
                            }`}>
                              {message.sender_name.charAt(0).toUpperCase()}
                            </div>
                          </div>
                  
                          {/* Message Bubble */}
                          <div className="flex flex-col">
                            {/* Sender Name - only show for other users or in group chats */}
                            {!fromCurrentUser && (
                              <div className="text-xs text-gray-600 mb-1">
                                {message.sender_name}
                              </div>
                            )}
                            <div className={`px-4 py-2 rounded-lg ${
                              fromCurrentUser ? 'bg-blue-500 text-white' : 'bg-white text-gray-900 border border-gray-200'
                            }`}>
                              {/* Message Content */}
                              {message.content && (
                                <p className="text-sm mb-2">{message.content}</p>
                              )}
                              
                              {/* File Display - Image or Voice */}
                              {message.file_url && (
                                <div className="mt-2">
                                  {isVoiceMessage(message.file_url) ? (
                                    // Voice Message Component
                                    <VoiceMessage 
                                      fileUrl={message.file_url}
                                      apiUrl={import.meta.env.VITE_API_URL}
                                    />
                                  ) : (
                                    // Image Display
                                    <img 
                                      src={`${import.meta.env.VITE_API_URL}${message.file_url}`} 
                                      alt="Shared image" 
                                      className="max-w-xs max-h-64 rounded-lg object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                      onClick={() => window.open(`${import.meta.env.VITE_API_URL}${message.file_url}`, '_blank')}
                                      onError={(e) => {
                                        console.error("❌ Image failed to load:", `${import.meta.env.VITE_API_URL}${message.file_url}`);
                                        const target = e.target as HTMLImageElement;
                                        target.style.display = 'none';
                                      }}
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                            <div className={`text-xs text-gray-500 mt-1 ${fromCurrentUser ? 'text-right' : 'text-left'}`}>
                              {formatTime(message.created_at)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                    
                  })
                )}
                {/* Invisible element to scroll to */}
                <div ref={messagesEndRef} />
            </div>
            
            {/* Fixed Message Input Area */}
            <div className="fixed bottom-0 left-80 right-0 border-t border-gray-200 bg-white p-4 z-30">
                {/* Voice Recorder */}
                {isRecording && (
                    <div className="mb-3">
                        <VoiceRecorder
                            onRecordingComplete={handleVoiceRecordingComplete}
                            onCancel={handleVoiceRecordingCancel}
                        />
                    </div>
                )}

                {/* Selected File Display */}
                {selectedFile && !isRecording && (
                    <div className="mb-3 p-2 bg-gray-50 rounded-lg flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                            </svg>
                            <span className="text-sm text-gray-700">{selectedFile.name}</span>
                            <span className="text-xs text-gray-500">({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                        </div>
                        <button
                            onClick={() => setSelectedFile(null)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                )}
                
                <div className="flex items-center space-x-3">
                    {/* File Input */}
                    <label className="cursor-pointer p-2 text-gray-500 hover:text-gray-700 transition-colors">
                        <input
                            type="file"
                            accept={conversationData?.other_user_id === Number(import.meta.env.VITE_AI_AGENT_ID) ? "audio/*" : "image/*,audio/*"}
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    setSelectedFile(file);
                                }
                            }}
                        />
                        {/* Paperclip icon for file upload (both AI agent and regular conversations) */}
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                    </label>

                    {/* Voice Record Button - Only for AI agent */}
                    {conversationData?.other_user_id === Number(import.meta.env.VITE_AI_AGENT_ID) && (
                        <button
                            onClick={() => setIsRecording(true)}
                            disabled={isRecording || isUploading}
                            className="p-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Record voice message"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            </svg>
                        </button>
                    )}
                    
                    <input
                        type="text"
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                handleSendMessage(message);
                            }
                        }}
                    />
                    <button 
                        onClick={() => handleSendMessage(message)} 
                        disabled={isUploading || (!message.trim() && !selectedFile)}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isUploading ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};