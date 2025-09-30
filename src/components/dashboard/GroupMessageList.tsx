import { authorizedAxios } from "../../axios";
import { useEffect, useState } from "react";
import { ChatContent } from "./ChatContent";
import { NewGroupModal } from "./NewGroupModal";
import { GroupMembers } from "./GroupMembers";

export type GroupChat = {
    id: number | null;
    is_group: boolean;
    name: string;
    created_at: string;
    member_count?: number;
}

export const GroupMessageList = () => {
    const [groups, setGroups] = useState<GroupChat[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
    const [error, setError] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [isMembersModalOpen, setIsMembersModalOpen] = useState<boolean>(false);
    const [selectedGroupForMembers, setSelectedGroupForMembers] = useState<number | null>(null);


    function onConversationCreated(conversationId: number) {
        setSelectedGroup(conversationId);
    }

    useEffect(() => {
        const fetchGroups = async () => {
            try {
                setIsLoading(true);
                setError("");
                const response = await authorizedAxios.get(`${import.meta.env.VITE_API_URL}/conversations/?type=group`);
                setGroups(response.data);
                
                // Auto-select first group if available and no group is selected
                if (response.data.length > 0 && selectedGroup === null) {
                    setSelectedGroup(response.data[0].id);
                }
            } catch (error: any) {
                console.error("Failed to fetch group conversations:", error);
                setError("Failed to load group conversations. Please try again.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchGroups();
    }, [selectedGroup]);

    const handleGroupCreated = (groupId: number) => {
        // Refresh the groups list to include the new group
        const fetchGroups = async () => {
            try {
                const response = await authorizedAxios.get(`${import.meta.env.VITE_API_URL}/conversations/?type=group`);
                setGroups(response.data);
                // Auto-select the newly created group
                setSelectedGroup(groupId);
            } catch (error: any) {
                console.error("Failed to fetch groups after creation:", error);
            }
        };
        fetchGroups();
    };

    const handleShowMembers = (groupId: number, event: React.MouseEvent) => {
        event.stopPropagation(); // Prevent group selection
        setSelectedGroupForMembers(groupId);
        setIsMembersModalOpen(true);
    };

    return (
        <div className="flex h-full">
            {/* Fixed Group List Sidebar */}
            <div className="fixed left-0 w-80 bg-white border-r border-gray-200 flex flex-col h-[calc(100vh-4rem-5vh)] top-[calc(4rem+5vh)] z-40">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900">Group Chats</h2>
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition-colors"
                    >
                        +New Group
                    </button>
                </div>
                
                {/* Group List */}
                <div className="flex-1 overflow-y-auto">
                    {isLoading ? (
                        <div className="p-4 text-center text-gray-500">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
                            <p>Loading groups...</p>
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
                                className="mt-2 px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition-colors"
                            >
                                Retry
                            </button>
                        </div>
                    ) : groups.length === 0 ? (
                        <div className="p-4 text-center text-gray-500">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <p className="text-sm">No group chats yet</p>
                            <p className="text-xs text-gray-400 mt-1">Create a new group to get started</p>
                        </div>
                    ) : (
                        groups.map((group) => (
                            <div
                                key={group.id}
                                onClick={() => setSelectedGroup(group.id)}
                                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                                    selectedGroup === group.id ? 'bg-green-50 border-green-200' : ''
                                }`}
                            >
                                <div className="flex items-center space-x-3">
                                    {/* Group Avatar */}
                                    <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-medium">
                                        {group.name.charAt(0).toUpperCase()}
                                    </div>
                                    
                                    {/* Group Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-sm font-medium text-gray-900 truncate">
                                                {group.name}
                                            </h3>
                                            <button
                                                onClick={(e) => handleShowMembers(group.id!, e)}
                                                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                                title="View members"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                                </svg>
                                            </button>
                                        </div>
                                        {group.member_count && (
                                            <p className="text-xs text-gray-400">
                                                {group.member_count} members
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Chat Content - Only show if there are groups and a group is selected */}
            {groups.length > 0 && selectedGroup && (
                <div className="ml-80 flex-1 h-[calc(100vh-4rem-5vh)]">
                    <ChatContent 
                        selectedChat={selectedGroup} 
                        conversationData={groups.find(group => group.id === selectedGroup)}
                        onConversationCreated={onConversationCreated}
                    />
                </div>
            )}

            {/* New Group Modal */}
            <NewGroupModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onGroupCreated={handleGroupCreated}
            />

            {/* Group Members Modal */}
            {selectedGroupForMembers && (
                <GroupMembers
                    conversationId={selectedGroupForMembers}
                    isOpen={isMembersModalOpen}
                    onClose={() => {
                        setIsMembersModalOpen(false);
                        setSelectedGroupForMembers(null);
                    }}
                    groupName={groups.find(group => group.id === selectedGroupForMembers)?.name || ""}
                />
            )}
        </div>
    );
};
