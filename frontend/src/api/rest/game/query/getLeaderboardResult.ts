import { apiFetch } from "@/api/apiFetch";
import type { LeaderboardResult } from "@/types/game/GameTypes";

export async function getLeaderboardResult(gameId: number, userId: number): Promise<LeaderboardResult>  {
    const response = await apiFetch(`/api/game/get-leaderboard-result?gameId=${gameId}&userId=${userId}`, {
        method: "GET",
        credentials: "include",
        headers: {
            "Accept": "application/json"
        }
    });
    if (response.status === 400) throw new Error(`Unable to retrieve leaderboard result.`);
    return await response.json();
}