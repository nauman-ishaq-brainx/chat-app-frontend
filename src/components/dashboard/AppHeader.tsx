import { useAuth } from "../../context";
import { useNavigate } from "react-router-dom";

export const AppHeader = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="bg-gray-800 text-white px-8 py-4 flex justify-between items-center shadow-lg gap-4">
      <div >
        <h1 className="text-2xl font-bold">
          Chat App
        </h1>
      </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/upload")}
              className="bg-green-500 text-white border-none px-4 py-2 rounded-md cursor-pointer text-sm font-medium hover:bg-green-600 transition-colors"
            >
              Upload Documents
            </button>
            <button
              onClick={() => navigate("/call")}
              className="bg-blue-500 text-white border-none px-4 py-2 rounded-md cursor-pointer text-sm font-medium hover:bg-blue-600 transition-colors"
            >
              AI Voice Call
            </button>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-lg font-bold">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <p className="text-sm font-medium m-0">
                  Welcome back, {user?.name || 'User'}
                </p>
                <p className="text-xs text-gray-400 m-0">
                  {user?.email}
                </p>
              </div>
            </div>
          </div>
        
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white border-none px-4 py-2 rounded-md cursor-pointer text-sm font-medium hover:bg-red-600 transition-colors"
        >
          Logout
        </button>
    </header>
  );
};