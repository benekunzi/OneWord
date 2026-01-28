import { ChallengeResult } from '../types/challenge';

const CHALLENGES_REF = 'challenges';
const RESULTS_REF = 'results';
const USER_STATS_REF = 'users';

export const challengeService = {
    /**
     * Fetches the active challenge for the given language.
     * Falls back to 'en' if specific language not found.
     */
    getActiveChallenge: async (lang: string = 'en') => {
    },

    /**
     * Submits a result for a user
     */
    submitResult: async (userId: string, challengeId: string, result: Omit<ChallengeResult, 'userId' | 'challengeId' | 'timestamp'>) => {
        const timestamp = Date.now();
        const pass = (result as any).pass;
        const score = pass ? Math.round(result.wpm * (result.accuracy / 100)) : 0;

        // Results are stored as: results/challengeId/userId
        // We might want to store per-language if leaderboards are separate, 
        // but for now let's assume one leaderboard per challenge ID?
        // Implementation plan said: results/challengeId/lang/userId
        // We'll stick to that. We need to know the lang here? 
        // Or maybe just store under challengeId if we assume ID implies lang?
        // The plan said: results/daily_2026_01_20/en/userId...
        // Let's assume 'en' for now or pass it in.

        // Wait, 'en' structure makes sense if the challenge text length varies significantly.
        // Let's add lang to arguments.
    },

    submitResultWithLang: async (userId: string, challengeId: string, lang: string, result: { wpm: number, accuracy: number }) => {
        const timestamp = Date.now();
        // Score rule: WPM * Accuracy (as fraction? or percentage?). Plan said WPM * Accuracy. 
        // Example: 500 WPM * 0.8 (80%) = 400 pts? OR 500 * 80 = 40000? 
        // Let's do WPM * (accuracy/100).
        // Also if accuracy < threshold (e.g. 60 or 80), score is 0? 
        // The service should probably just store what is passed, logic should be in the UI/business layer?
        // Better to encapsulate "Score Calculation" here.

        const PASS_THRESHOLD = 70; // 70% accuracy required
        let score = 0;
        if (result.accuracy >= PASS_THRESHOLD) {
            score = Math.round(result.wpm * (result.accuracy / 100));
        }

        const finalResult: ChallengeResult = {
            userId,
            challengeId,
            wpm: result.wpm,
            accuracy: result.accuracy,
            score,
            timestamp
        };

        const path = `${RESULTS_REF}/${challengeId}/${lang}/${userId}`
    },

    getLeaderboard: async (challengeId: string, lang: string = 'en') => {
        const path = `${RESULTS_REF}/${challengeId}/${lang}`;
    }
};
