import { CHAT_TYPES } from "../../constants";


export const ChatSelector = ({ onSelectChat, selectedChat }: { onSelectChat: (chat: string) => void, selectedChat: string }) => {
  return <div className="flex w-full h-[5vh] bg-blue-500 justify-between items-center">
    <button onClick={() => onSelectChat(CHAT_TYPES.DM)} className= {`w-1/2 h-full bg-blue-500 ${selectedChat === CHAT_TYPES.DM ? 'bg-blue-700' : 'bg-blue-500'}`}>DM</button>
    <button onClick={() => onSelectChat(CHAT_TYPES.GROUP)} className= {`w-1/2 h-full bg-blue-500 ${selectedChat === CHAT_TYPES.GROUP ? 'bg-blue-700' : 'bg-blue-500'}`}>GROUP</button>


  </div>;
};