import { authorizedAxios } from "../../axios";
import { useEffect, useState } from "react";

export type GroupMember = {
    id: number;
    name: string;
    email: string;
}

interface GroupMembersProps {
    conversationId: number;
    isOpen: boolean;
    onClose: () => void;
    groupName: string;
}

export const GroupMembers = ({ conversationId, isOpen, onClose, groupName }: GroupMembersProps) => {
    const [members, setMembers] = useState<GroupMember[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    useEffect(() => {
        if (isOpen && conversationId) {
            fetchMembers();
        }
    }, [isOpen, conversationId]);

    const fetchMembers = async () => {
        try {
            setIsLoading(true);
            setError("");
            const response = await authorizedAxios.get(`${import.meta.env.VITE_API_URL}/conversations/${conversationId}/members`);
            console.log(response.data);
            setMembers(response.data.members);
        } catch (error: any) {
            console.error("Failed to fetch group members:", error);
            setError("Failed to load group members. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-96 max-h-[80vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">Group Members</h3>
                        <p className="text-sm text-gray-500">{groupName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                    {isLoading ? (
                        <div className="p-4 text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
                            <p className="text-gray-500">Loading members...</p>
                        </div>
                    ) : error ? (
                        <div className="p-4 text-center">
                            <div className="text-red-500 mb-2">
                                <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            </div>
                            <p className="text-red-600 text-sm mb-2">{error}</p>
                            <button 
                                onClick={fetchMembers}
                                className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition-colors"
                            >
                                Retry
                            </button>
                        </div>
                    ) : members.length === 0 ? (
                        <div className="p-4 text-center text-gray-500">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                                </svg>
                            </div>
                            <p className="text-sm">No members found</p>
                        </div>
                    ) : (
                        <div className="p-4">
                            <div className="mb-3">
                                <p className="text-sm text-gray-500">
                                    {members.length} {members.length === 1 ? 'member' : 'members'}
                                </p>
                            </div>
                            <div className="space-y-3">
                                {members.map((member) => (
                                    <div key={member.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg">
                                        {/* Member Avatar */}
                                        <div className="w-10 h-10 bg-gray-500 rounded-full flex items-center justify-center text-white font-medium">
                                            {member.name.toUpperCase()}
                                        </div>
                                        
                                        {/* Member Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center space-x-2">
                                            </div>
                                            <p className="text-xs text-gray-500 truncate">
                                                {member.email}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-200">
                    <button
                        onClick={onClose}
                        className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};
