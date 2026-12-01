import { useState } from 'react';
import { categoryById } from './data/challenges';
import { useRoute } from './lib/router';
import { usePassport } from './state/store';
import { CategoryPage } from './components/CategoryPage';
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
  const { state } = usePassport();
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

  let screen: React.ReactNode;
  if (!state.team) {
    screen = <Register />;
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
    </>
  );
}
