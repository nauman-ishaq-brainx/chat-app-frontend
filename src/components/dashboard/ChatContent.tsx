import { useEffect, useState, useRef } from "react";
import { authorizedAxios } from "../../axios";
import { useAuth } from "../../context";
import { formatTime } from "../../utils/timeUtils";
import { io, Socket } from "socket.io-client";

export type Message = {
    id: number;
    content: string;
    created_at: string;
    sender_id: number;
    sender_name: string;
}

export const ChatContent = ({ selectedChat, conversationData, onConversationCreated }: { selectedChat: number | null, conversationData?: any, onConversationCreated?: (conversationId: number) => void }) => {

    console.log("🚀 onConversationCreated", selectedChat);
    const [messages, setMessages] = useState<Message[]>([]);
    const [message, setMessage] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string>("");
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
        console.log("🚀 selectedChat", selectedChat);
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
                console.log("🔌 Connected to Socket.IO server");
            });

            socketRef.current.on("disconnect", () => {
                console.log("🔌 Disconnected from Socket.IO server");
            });

            socketRef.current.on("connect_error", (error) => {
                console.error("🔌 Socket.IO connection error:", error);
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
            if (response.conversationId === selectedChat) {
              fetchChat();
            }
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
        try {
            // Prepare the request body based on whether we have a conversation ID or need recipientId
            const requestBody: any = { content: message };
            
            if (selectedChat && selectedChat !== -1) {
                // If we have a conversation ID, use it
                requestBody.conversationId = selectedChat;
            } else if (conversationData?.other_user_id) {
                // If no conversation ID but we have recipientId, use that
                requestBody.recipientId = conversationData.other_user_id;
            }
            
            const response = await authorizedAxios.post(`${import.meta.env.VITE_API_URL}/messages`, requestBody);
            console.log("🚀 response", response.data);
            console.log(onConversationCreated)
            
            onConversationCreated?.(response.data.conversationId);
            socketRef.current?.emit("sendMessage", response.data);
            
            // Add the new message to the local state
            fetchChat();
            setMessage(""); // Clear the input field
        } catch (error: any) {
            console.error("Failed to send message:", error);
            setError("Failed to send message. Please try again.");
        }
    }


    const isCurrentUser = (senderId: number) => {
        return user?.id === senderId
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
        <div className="flex-1 bg-gray-50 flex flex-col">
            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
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
                              <p className="text-sm">{message.content}</p>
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
            
            {/* Message Input Area */}
            <div className="border-t border-gray-200 bg-white p-4">
                <div className="flex items-center space-x-3">
                    <input
                        type="text"
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                    />
                    <button onClick={() => handleSendMessage(message)} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};