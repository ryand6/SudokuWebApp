import type { PrivateGamePlayerState } from "@/types/game/GameTypes";
import { isBoardNumberComplete } from "@/utils/game/boardStateUtils";
import { useEffect, useMemo, type Dispatch, type SetStateAction } from "react";

export function useVerifyCompletedBoardNumbers(
    privateGameState: PrivateGamePlayerState | undefined | null
): Set<number> {
    return useMemo(() => {
        const completedNumbers = new Set<number>();

        if (!privateGameState?.boardState) {
            return completedNumbers;
        }
        for (let x = 1; x < 10; x++) {
            if (isBoardNumberComplete(x, privateGameState?.boardState)) {
                completedNumbers.add(x);
            }
        }
        return completedNumbers;
    }, [privateGameState?.boardState]);
}