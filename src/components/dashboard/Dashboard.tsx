import { CHAT_TYPES } from "../../constants";
import { AppHeader } from "./AppHeader";
import { ChatSelector } from "./ChatSelector";
import { useState } from "react";
import { DirectMessage } from "./DirectMessage";
import { GroupMessageList } from "./GroupMessageList";

export const Dashboard = () => {
  const [selectedChat, setSelectedChat] = useState<string>(CHAT_TYPES.DM);
  return (
    <div className="h-screen flex flex-col">
      {/* Fixed Header */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <AppHeader />
        <ChatSelector onSelectChat={setSelectedChat} selectedChat={selectedChat}/>
      </div>
      
      {/* Chat Content with top padding to account for fixed header */}
      <div className="flex-1 pt-[calc(4rem+5vh)]">
        {selectedChat === CHAT_TYPES.DM && <DirectMessage />}
        {selectedChat === CHAT_TYPES.GROUP && <GroupMessageList />}
      </div>
    </div>
  );
};