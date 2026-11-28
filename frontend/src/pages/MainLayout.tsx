import { useGetCurrentUser } from "@/api/rest/users/query/useGetCurrentUser";
import { UserSettings } from "@/components/users/UserSettings";
import { WebSocketReconnectScreen } from "@/components/global/WebSocketReconnectScreen";
import { useWebSocketContext } from "@/context/WebSocketProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useLogout } from "@/api/rest/users/mutate/useLogout";
import { LogoutAlertDialog } from "@/components/ui/custom/LogoutAlertDialog";

export default function MainLayout() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { isConnected } = useWebSocketContext();
	const { data: user } = useGetCurrentUser();
	const [logoutAlertOpen, setLogoutAlertOpen] = useState(false);

	if (user) {
		document.documentElement.classList.remove(
			"theme-midnight", "theme-classic", "theme-dusk"
		);
		if (user.userSettings.theme !== "HEARTHSIDE") {
			document.documentElement.classList.add(`theme-${user.userSettings.theme.toLowerCase()}`);
		}
	}

	const logoutHandler = useLogout();

	return (
		<>
			<div className="min-h-screen md:h-screen flex flex-col">
				<header className="bg-header h-16 text-primary-foreground px-4 py-3">
					<div className="w-full h-full mx-auto flex items-center justify-between px-5">
						<h1 
							className="font-bold text-3xl cursor-pointer"
							onClick={() => navigate("/")}
						>
							KachiDoku
						</h1>
						{
							user && (
								<UserSettings 
									settings={user.userSettings}
									setLogoutAlertOpen={setLogoutAlertOpen}
									queryClient={queryClient} 
									navigate={navigate} 
								/>
							)
						}
					</div>
				</header>

				<main className="flex-1 md:min-h-0 overflow-y-auto">
					{
						(!isConnected && user) ? 
							<WebSocketReconnectScreen />
						:
							<>
								<Outlet/>
								<LogoutAlertDialog 
									open={logoutAlertOpen} 
									handleContinueClick={() => logoutHandler.mutate()} 
									setOpen={setLogoutAlertOpen} 
								/>     
							</>
					}
				</main>

			</div>
			<footer className="bg-sidebar tracking-wide font-semibold text-sidebar-foreground px-4 py-4 text-sm text-center font-display">
				<div className="flex justify-center items-center gap-3">
					<Link to="/about" className="hover:text-primary">About</Link>
					<span>&middot;</span>
					<Link to="/privacy-policy" className="hover:text-primary">Privacy Policy</Link>
					<span>&middot;</span>
					<Link to="/change-log" className="hover:text-primary">Change Log</Link>
				</div>
			</footer>
		</>
		
	);
}