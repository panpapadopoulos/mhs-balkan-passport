import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { categoryById } from './data/challenges';
import { useRoute } from './lib/router';
import { usePassport } from './state/store';
import { CategoryPage } from './components/CategoryPage';
import { Celebration } from './components/Celebration';
import { Certificate } from './components/Certificate';
import { Cover } from './components/Cover';
import { Dashboard } from './components/Dashboard';
import { Itinerary } from './components/Itinerary';
import { Leaderboard } from './components/Leaderboard';
import { More } from './components/More';
import { Register } from './components/Register';
import { Shell } from './components/Shell';

const SESSION_KEY = 'balkan-passport:opened';

function readOpened(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const { state, progress, dispatch } = usePassport();
  const route = useRoute();
  const [coverOpen, setCoverOpen] = useState(readOpened);

  const opened = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* private mode */
    }
    setCoverOpen(true);
  };

  // Every tab or page opens at the top, not wherever the last one was scrolled to.
  const routeKey = route.name === 'page' ? `page/${route.category}` : route.name;
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [routeKey]);

  // One-time celebration when all nine challenges are done. The short delay
  // lets the last stamp land on its page first.
  const [celebrating, setCelebrating] = useState(false);
  const shouldCelebrate = Boolean(state.team) && progress.allDone && !state.celebrated && coverOpen;
  useEffect(() => {
    if (!shouldCelebrate) return setCelebrating(false);
    const id = window.setTimeout(() => setCelebrating(true), 1300);
    return () => window.clearTimeout(id);
  }, [shouldCelebrate]);
  const closeCelebration = useCallback(() => {
    dispatch({ type: 'celebrated' });
    setCelebrating(false);
  }, [dispatch]);

  let screen: React.ReactNode;
  if (!state.team) {
    // Before a passport is issued, the schedule is still viewable.
    screen =
      route.name === 'itinerary' ? (
        <div className="flex min-h-dvh flex-col bg-navy-deep">
          <header className="leather sticky top-0 z-30 border-b border-gold/25 px-4 pt-[max(env(safe-area-inset-top),10px)] pb-2.5">
            <div className="mx-auto flex max-w-[640px] items-center">
              <a href="#/" className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-gold-bright">
                <ArrowLeft size={19} /> Back to issue my passport
              </a>
            </div>
          </header>
          <div className="flex flex-1 flex-col">
            <Itinerary />
          </div>
        </div>
      ) : (
        <Register />
      );
  } else {
    let page: React.ReactNode;
    switch (route.name) {
      case 'page': {
        const cat = categoryById(route.category);
        page = cat ? <CategoryPage category={cat} /> : <Dashboard />;
        break;
      }
      case 'itinerary':
        page = <Itinerary />;
        break;
      case 'leaderboard':
        page = <Leaderboard />;
        break;
      case 'certificate':
        page = <Certificate />;
        break;
      case 'more':
        page = <More />;
        break;
      default:
        page = <Dashboard />;
    }
    screen = <Shell route={route}>{page}</Shell>;
  }

  return (
    <>
      {screen}
      {!coverOpen && <Cover onOpened={opened} />}
      {celebrating && <Celebration onClose={closeCelebration} />}
    </>
  );
}
