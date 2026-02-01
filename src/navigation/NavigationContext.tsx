import { createContext, useContext, useState, type ReactNode } from 'react';

type Screen = 'main' | 'reader' | 'result';

type NavigationContextType = {
    currentScreen: Screen;
    navigate: (screen: Screen) => void;
    goBack: () => void;
};

const NavigationContext = createContext<NavigationContextType | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
    const [currentScreen, setCurrentScreen] = useState<Screen>('main');
    const [history, setHistory] = useState<Screen[]>(['main']);

    const navigate = (screen: Screen) => {
        setHistory((prev) => [...prev, screen]);
        setCurrentScreen(screen);
    };

    const goBack = () => {
        setHistory((prev) => {
            if (prev.length <= 1) return prev;
            const newHistory = prev.slice(0, -1);
            setCurrentScreen(newHistory[newHistory.length - 1]);
            return newHistory;
        });
    };

    return (
        <NavigationContext.Provider value={{ currentScreen, navigate, goBack }}>
            {children}
        </NavigationContext.Provider>
    );
}

export function useNavigation() {
    const context = useContext(NavigationContext);
    if (!context) {
        throw new Error('useNavigation must be used within NavigationProvider');
    }
    return context;
}
