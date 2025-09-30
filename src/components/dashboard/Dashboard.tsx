import { CHAT_TYPES } from "../../constants";
import { AppHeader } from "./AppHeader";
import { ChatSelector } from "./ChatSelector";
import { useState } from "react";
import { DirectMessage } from "./DirectMessage";


export const Dashboard = () => {
  const [selectedChat, setSelectedChat] = useState<string>(CHAT_TYPES.DM);
    return <div className="h-screen flex flex-col">
      <AppHeader />
      <ChatSelector onSelectChat={setSelectedChat} selectedChat={selectedChat}/>
      <div className="flex-1 overflow-hidden">
        {selectedChat === CHAT_TYPES.DM && <DirectMessage />}
      </div>
    </div>;
};