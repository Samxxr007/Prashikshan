import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/authContext";

export default function Layout({ children }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex bg-[#0d0f1a] text-white min-h-screen">
      
      {/* Sidebar */}
      <aside className="w-64 bg-[#111827] border-r border-gray-700 p-6 space-y-6">
        <h1 className="text-2xl font-bold tracking-wide text-blue-400">
          PRASHIKSHAN
        </h1>
        <nav className="flex flex-col space-y-4 text-lg">
          <Link to="/dashboard" className="hover:text-blue-400">Dashboard</Link>
          <Link to="/student/profile" className="hover:text-blue-400">Edit Profile</Link>
          <Link to="/student/view" className="hover:text-blue-400">View Profile</Link>
          <Link to="/student/recommend" className="hover:text-pink-400">Recommendations</Link>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="text-left text-red-400 hover:text-red-500"
        >
          Logout
        </button>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-10 overflow-y-auto">{children}</main>
    </div>
  );
}
