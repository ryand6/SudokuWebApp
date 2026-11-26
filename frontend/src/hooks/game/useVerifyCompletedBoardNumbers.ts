import type { PrivateGamePlayerState } from "@/types/game/GameTypes";
import { isBoardNumberComplete } from "@/utils/game/boardStateUtils";
import { useEffect, type Dispatch, type SetStateAction } from "react";

export function useVerifyCompletedBoardNumbers(
    privateGameState: PrivateGamePlayerState | undefined | null,
    completedBoardNumbers: Set<number>,
    setCompletedBoardNumbers: Dispatch<SetStateAction<Set<number>>>
) {
    useEffect(() => {
        if (!privateGameState?.boardState) return;
        for (let x = 1; x < 10; x++) {
            if (isBoardNumberComplete(x, privateGameState?.boardState)) {
                setCompletedBoardNumbers(completedBoardNumbers.add(x));
            }
        }
    }, [privateGameState?.boardState]);
}