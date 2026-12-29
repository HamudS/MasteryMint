import React, { lazy, Suspense, useEffect } from 'react';
import { Shell } from './components/Shell';
import { Spinner } from './components/ui';
import { Route, useRoute } from './lib/router';
import { useTheme } from './lib/theme';
import { Landing } from './pages/Landing';

const Today = lazy(() => import('./pages/Today'));
const Library = lazy(() => import('./pages/Library'));
const NewModule = lazy(() => import('./pages/NewModule'));
const ModulePage = lazy(() => import('./pages/ModulePage'));
const Practice = lazy(() => import('./pages/Practice'));
const Session = lazy(() => import('./pages/Session'));
const Progress = lazy(() => import('./pages/Progress'));
const Settings = lazy(() => import('./pages/Settings'));

const TITLES: Partial<Record<Route['name'], string>> = {
  today: 'Today',
  library: 'Library',
  new: 'New study set',
  module: 'Study set',
  practice: 'Practice',
  session: 'Session',
  progress: 'Progress',
  settings: 'Settings',
};

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto flex max-w-read flex-col gap-3 px-4 py-16">
        <h1 className="text-h1 font-semibold">This page didn’t load</h1>
        <p className="text-ink-2">Reload the page to try again. Your modules and progress are still saved in this browser.</p>
        <button type="button" className="self-start font-bold underline" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}

const Page: React.FC<{ route: Route }> = ({ route }) => {
  switch (route.name) {
    case 'today':
      return <Today />;
    case 'library':
      return <Library />;
    case 'new':
      return <NewModule />;
    case 'module':
      return <ModulePage id={route.id} step={route.step} />;
    case 'practice':
      return <Practice />;
    case 'progress':
      return <Progress />;
    case 'settings':
      return <Settings />;
    default:
      return null;
  }
};

export default function App() {
  const route = useRoute();
  useTheme();

  useEffect(() => {
    const title = TITLES[route.name];
    document.title = title ? `${title} · MasteryMint` : 'MasteryMint: turn what you read into what you remember';
  }, [route.name]);

  if (route.name === 'landing') return <Landing />;

  return (
    <ErrorBoundary key={route.name}>
      <Suspense fallback={<Spinner />}>
        {route.name === 'session' ? (
          <Session mode={route.mode} id={route.id} />
        ) : (
          <Shell route={route}>
            <Page route={route} />
          </Shell>
        )}
      </Suspense>
    </ErrorBoundary>
  );
}
