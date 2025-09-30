import { authorizedAxios } from "../../axios";
import { useEffect, useState } from "react";
import { ChatContent } from "./ChatContent";
import { NewDmModal } from "./NewDmModal";

export type Chat = {
    id: number | null;
    is_group: boolean;
    other_user_id: number;
    other_user_email: string;
    other_user_name: string;
    created_at: string;
}

export const MessageList = () => {
    const [dms, setDms] = useState<Chat[]>([]);
    const [selectedChat, setSelectedChat] = useState<number | null>(null);
    const [error, setError] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

    useEffect(() => {
        const fetchMessages = async () => {
            try {
                setIsLoading(true);
                setError("");
                const response = await authorizedAxios.get(`${import.meta.env.VITE_API_URL}/conversations/?type=dm`);
                setDms(response.data);
                
                // Auto-select first chat if available and no chat is selected
                if (response.data.length > 0 && selectedChat === null) {
                    setSelectedChat(response.data[0].id);
                }
            } catch (error: any) {
                console.error("Failed to fetch conversations:", error);
                setError("Failed to load conversations. Please try again.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchMessages();
    }, [selectedChat]);

    const handleSelectUser = (user: { id: number; name: string; email: string }) => {
        // Create a new DM entry with null conversation ID
        const newDm: Chat = {
            id: -1, // Keep conversation ID as null for new conversations
            is_group: false,
            other_user_id: user.id,
            other_user_email: user.email,
            other_user_name: user.name,
            created_at: new Date().toISOString()
        };
        
        // Add the new DM to the list
        setDms(prevDms => [newDm, ...prevDms]);
        
        // Select the new DM (using a special identifier for new conversations)
        setSelectedChat(-1); // Use -1 to indicate a new conversation
    };

    const handleConversationCreated = (conversationId: number) => {
        // Update the DM list with the new conversation ID
        setDms(prevDms => 
            prevDms.map(dm => 
                dm.id === -1
                    ? { ...dm, id: conversationId }
                    : dm
            )
        );
        
        // Update selected chat to the new conversation ID
        setSelectedChat(conversationId);
    };


    return (
        <div className="flex h-full">
            {/* Fixed Chat List Sidebar */}
            <div className="fixed left-0 w-80 bg-white border-r border-gray-200 flex flex-col h-[calc(100vh-4rem-5vh)] top-[calc(4rem+5vh)] z-40">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900">Direct Messages</h2>
                    <button 
                        onClick={() => {setSelectedChat(-1); setIsModalOpen(true)}}
                        className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                    >
                        +New
                    </button>
                </div>
                
                {/* Chat List */}
                <div className="flex-1 overflow-y-auto">
                    {isLoading ? (
                        <div className="p-4 text-center text-gray-500">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                            <p>Loading conversations...</p>
                        </div>
                    ) : error ? (
                        <div className="p-4 text-center">
                            <div className="text-red-500 mb-2">
                                <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            </div>
                            <p className="text-red-600 text-sm">{error}</p>
                            <button 
                                onClick={() => window.location.reload()} 
                                className="mt-2 px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                            >
                                Retry
                            </button>
                        </div>
                    ) : dms.length === 0 ? (
                        <div className="p-4 text-center text-gray-500">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            </div>
                            <p className="text-sm">No conversations yet</p>
                            <p className="text-xs text-gray-400 mt-1">Start a new conversation to get started</p>
                        </div>
                    ) : (
                        dms.map((chat) => (
                            <div
                                key={chat.id}
                                onClick={() => setSelectedChat(chat.id)}
                                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                                    selectedChat === chat.id ? 'bg-blue-50 border-blue-200' : ''
                                }`}
                            >
                                <div className="flex items-center space-x-3">
                                    {/* Avatar */}
                                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                                        {chat.other_user_name.charAt(0).toUpperCase()}
                                    </div>
                                    
                                    {/* Chat Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-sm font-medium text-gray-900 truncate">
                                                {chat.other_user_name}
                                            </h3>
                                        </div>
                                        <p className="text-xs text-gray-500 truncate">
                                            {chat.other_user_email}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Chat Content - Only show if there are messages and a chat is selected */}
            {dms.length > 0 && selectedChat && (
                <div className="ml-80 flex-1 h-[calc(100vh-4rem-5vh)]">
                    <ChatContent 
                        selectedChat={selectedChat} 
                        conversationData={dms.find(chat => chat.id === selectedChat)}
                        onConversationCreated={handleConversationCreated}
                    />
                </div>
            )}

            {/* New DM Modal */}
            <NewDmModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSelectUser={handleSelectUser}
                existingConversations={dms}
            />
        </div>
    );
};