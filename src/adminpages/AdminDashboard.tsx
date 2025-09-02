import React from "react";
import { useUser, UserButton } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { FaLink, FaBook, FaUsers, FaHome, FaCalendarAlt, FaCog } from "react-icons/fa";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";

const allowedEmails = [
	"shivangk512@gmail.com",
	"namdapha-webad@ds.study.iitm.ac.in",
	"25f2000910@ds.study.iitm.ac.in",
];

const sectionCards = [
	{ title: "Important Links", route: "/admin/important-links", icon: <FaLink size={32} /> },
	{ title: "Resource Hub", route: "/admin/resource-hub", icon: <FaBook size={32} /> },
	{ title: "Teams", route: "/admin/teams", icon: <FaUsers size={32} /> },
	{ title: "House Council", route: "/admin/house-council", icon: <FaHome size={32} /> },
	{ title: "Events", route: "/admin/events", icon: <FaCalendarAlt size={32} /> },
	{ title: "Settings", route: "/admin/settings", icon: <FaCog size={32} /> }, // Added Settings card
];

const AdminDashboard: React.FC = () => {
	const { user } = useUser();
	const navigate = useNavigate();

	// Block access if not allowed
	if (!user || !allowedEmails.includes(user.emailAddresses[0]?.emailAddress)) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
				<Card className="backdrop-blur-lg bg-white/80 dark:bg-gray-900 p-10 rounded-2xl shadow-2xl border border-border w-full max-w-sm text-center animate-fade-in">
					<CardHeader>
						<CardTitle className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">Access Denied</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="text-gray-700 dark:text-gray-300 mb-6">You do not have permission to view this page.</p>
						<Button
							onClick={() => window.Clerk?.signOut(() => window.location.href = "/admin")}
							className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold px-6 py-2 rounded-lg shadow hover:from-indigo-700 hover:to-purple-700 transition-all duration-200"
						>
							Sign Out & Go to Login
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col">
			{/* Top bar with logo and user info */}
			<nav className="w-full flex items-center justify-between px-8 py-4 mb-8 border-b border-border bg-white/80 dark:bg-gray-900 shadow-lg rounded-b-2xl fixed top-0 left-0 right-0 z-10">
				<div className="flex items-center gap-3">
					<img
						src="https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
						alt="Logo"
						className="w-12 h-12 rounded-full border-2 border-border shadow-lg bg-white/60 dark:bg-gray-900"
						style={{ objectFit: "cover" }}
					/>
					<span className="text-xl font-bold text-gray-900 dark:text-gray-100 ml-2">Admin Dashboard</span>
				</div>
				<div className="flex items-center gap-3">
					<span className="font-semibold text-sm px-4 py-2 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-200 shadow">
						{user.emailAddresses[0]?.emailAddress}
					</span>
					<UserButton afterSignOutUrl="/admin" />
				</div>
			</nav>

			{/* Heading */}
			<div className="w-full flex justify-center mt-32 mb-10 px-2">
				<h1
					className="text-center text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent"
					style={{
						fontFamily: "'Montserrat', 'Poppins', 'Segoe UI', Arial, sans-serif",
					}}
				>
					Welcome {user.fullName || user.emailAddresses[0]?.emailAddress} !
				</h1>
			</div>

			{/* Cards Section */}
			<div className="flex-1 flex items-start justify-center w-full">
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-5xl px-4 sm:px-6 md:px-8 py-8">
					{sectionCards.map((card, idx) => (
						<Card
							key={card.title}
							className="relative bg-white/80 dark:bg-gray-900 border border-border shadow-xl rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center cursor-pointer transition-transform duration-300 hover:scale-105 hover:bg-white dark:hover:bg-gray-800 animate-fade-in"
							style={{ animationDelay: `${idx * 0.1}s` }}
							onClick={() => navigate(card.route)}
						>
							{/* Admin tag in top right corner */}
							<span className="absolute top-4 right-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg animate-pulse z-10">
								Admin
							</span>
							<CardHeader className="mb-2 flex flex-col items-center">
								<span className="mb-2 text-indigo-600 dark:text-purple-400 drop-shadow-lg">{card.icon}</span>
								<CardTitle className="text-lg font-bold text-gray-900 dark:text-gray-100 text-center">{card.title}</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-gray-700 dark:text-gray-300 text-center mb-4">
									{card.title === "Settings"
										? "Change theme and admin preferences."
										: `Update or manage ${card.title.toLowerCase()} here.`}
								</p>
							</CardContent>
						</Card>
					))}
				</div>
			</div>

			{/* Animations */}
			<style>
				{`
          .animate-fade-in {
            animation: fadeIn 0.7s ease both;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px);}
            to { opacity: 1; transform: translateY(0);}
          }
          .animate-pulse {
            animation: pulse 1.5s infinite;
          }
          @keyframes pulse {
            0% { box-shadow: 0 0 0 0 rgba(99,102,241,0.7);}
            70% { box-shadow: 0 0 0 10px rgba(99,102,241,0);}
            100% { box-shadow: 0 0 0 0 rgba(99,102,241,0);}
          }
        `}
			</style>
		</div>
	);
};

export default AdminDashboard;