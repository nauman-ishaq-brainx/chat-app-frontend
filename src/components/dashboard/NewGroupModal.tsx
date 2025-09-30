import { useEffect, useState } from "react";
import { authorizedAxios } from "../../axios";
import { useAuth } from "../../context";

type User = {
    id: number;
    name: string;
    email: string;
};

type NewGroupModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onGroupCreated: (groupId: number) => void;
};

export const NewGroupModal = ({ isOpen, onClose, onGroupCreated }: NewGroupModalProps) => {
    const {user} = useAuth()
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
    const [groupName, setGroupName] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isOpen) {
            setGroupName("");
            setSelectedUsers([]);
            setSearchTerm("");
            setUsers([]);
            setError("");
            return;
        }

        const fetchUsers = async () => {
            setIsLoading(true);
            setError("");
            try {
                const response = await authorizedAxios.get(`${import.meta.env.VITE_API_URL}/users`);
                setUsers(response.data.filter((currUser: User) => currUser.id !== user?.id));
            } catch (err: any) {
                console.error("Failed to fetch users:", err);
                setError("Failed to load users. Please try again.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchUsers();
    }, [isOpen]);

    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleUserToggle = (userId: number) => {
        setSelectedUsers(prev => 
            prev.includes(userId) 
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const handleCreateGroup = async () => {
        if (!groupName.trim()) {
            setError("Group name is required");
            return;
        }
        if (selectedUsers.length === 0) {
            setError("Please select at least one member");
            return;
        }

        setIsCreating(true);
        setError("");

        try {
            const response = await authorizedAxios.post(`${import.meta.env.VITE_API_URL}/conversations/`, {
                name: groupName,
                memberIds: selectedUsers
            });
            
            // Call the callback with the new group ID
            onGroupCreated(response.data.conversation.id);
            
            // Close the modal
            onClose();
        } catch (error: any) {
            console.error("Failed to create group:", error);
            if (error.response?.data?.message) {
                setError(error.response.data.message);
            } else {
                setError("Failed to create group. Please try again.");
            }
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-gray-900">Create New Group</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
                        {error}
                    </div>
                )}

                <div className="space-y-4">
                    {/* Group Name Input */}
                    <div>
                        <label htmlFor="groupName" className="block text-sm font-medium text-gray-700 mb-2">
                            Group Name
                        </label>
                        <input
                            id="groupName"
                            type="text"
                            placeholder="Enter group name"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                        />
                    </div>

                    {/* Search Users */}
                    <div>
                        <label htmlFor="searchUsers" className="block text-sm font-medium text-gray-700 mb-2">
                            Add Members
                        </label>
                        <input
                            id="searchUsers"
                            type="text"
                            placeholder="Search users by name or email..."
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Selected Members Count */}
                    {selectedUsers.length > 0 && (
                        <div className="text-sm text-gray-600">
                            {selectedUsers.length} member{selectedUsers.length !== 1 ? 's' : ''} selected
                        </div>
                    )}

                    {/* Users List */}
                    <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
                        {isLoading ? (
                            <div className="p-4 text-center text-gray-500">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-500 mx-auto mb-2"></div>
                                <p>Loading users...</p>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="p-4 text-center text-gray-500">
                                <p>No users found</p>
                            </div>
                        ) : (
                            filteredUsers.map((user) => (
                                <div
                                    key={user.id}
                                    className="flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                    onClick={() => handleUserToggle(user.id)}
                                >
                                    <div className="flex items-center space-x-3 flex-1">
                                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-medium text-sm">
                                            {user.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                            <p className="text-xs text-gray-500">{user.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex-shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={selectedUsers.includes(user.id)}
                                            onChange={() => handleUserToggle(user.id)}
                                            className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                            disabled={isCreating}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleCreateGroup}
                            disabled={isCreating || !groupName.trim() || selectedUsers.length === 0}
                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isCreating ? "Creating..." : "Create Group"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

