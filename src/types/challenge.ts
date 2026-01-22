export interface Question {
    id: string;
    text: string;
    options: string[];
    correctIndex: number;
}

export interface ChallengeContent {
    title: string;
    subtitle: string;
    text: string;
    questions: Question[];
}

export interface Challenge {
    id: string;
    activeDate: string; // ISO date string YYYY-MM-DD
    content: {
        [lang: string]: ChallengeContent;
    };
}

export interface ChallengeResult {
    userId: string;
    challengeId: string;
    wpm: number;
    accuracy: number;
    score: number;
    timestamp: number;
}

export interface UserStats {
    totalWins: number;
    maxSpeed: number;
    totalChallenges: number;
}
