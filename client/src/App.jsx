import { useEffect, useState } from 'react';
import { ToastProvider, useToast } from './context/ToastContext';
import { GameProvider, useGame } from './context/GameContext';
import WelcomeScreen from './components/WelcomeScreen';
import GameScreen from './components/GameScreen';
import LoadingScreen from './components/LoadingScreen';

function Router() {
  const { ready, initError } = useGame();
  const toast = useToast();
  const [screen, setScreen] = useState('welcome');

  useEffect(() => {
    const onReady = () =>
      toast.show({
        variant: 'success',
        title: 'Ready to play offline',
        message: 'BariQuest is installed in your browser cache.',
      });
    window.addEventListener('bq:offline-ready', onReady);
    return () => window.removeEventListener('bq:offline-ready', onReady);
  }, [toast]);

  if (initError) {
    return (
      <LoadingScreen
        error={`Could not open the local database: ${initError.message}. Private browsing may block IndexedDB.`}
      />
    );
  }
  if (!ready) return <LoadingScreen />;

  return screen === 'welcome' ? (
    <WelcomeScreen onStart={() => setScreen('game')} />
  ) : (
    <GameScreen onExit={() => setScreen('welcome')} />
  );
}

export default function App() {
  return (
    <div className="app-backdrop flex h-dvh w-full items-stretch justify-center sm:items-center sm:p-6">
      <div className="relative flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-paper shadow-2xl shadow-black/60 sm:h-[min(900px,100%)] sm:rounded-[6px] sm:outline sm:outline-1 sm:outline-black/40">
        <ToastProvider>
          <GameProvider>
            <Router />
          </GameProvider>
        </ToastProvider>
      </div>
    </div>
  );
}
