import React, { lazy, Suspense, useCallback, useMemo } from "react";
import { useNavigation } from "./hooks/useNavigation";
import { AppLayout } from "./layouts/AppLayout";
import { HomePage } from "./pages/HomePage";
import { Loader } from "./ui/components/Loader";

// Lazy load pages with better error handling
const StudyPage = lazy(() =>
  import("./pages/StudyPage")
    .then((module) => ({ default: module.StudyPage }))
    .catch((err) => {
      console.error("Failed to load StudyPage:", err);
      return { default: () => <div>Failed to load Study Page</div> };
    })
);

const DashboardPage = lazy(() =>
  import("./pages/DashboardPage")
    .then((module) => ({ default: module.DashboardPage }))
    .catch((err) => {
      console.error("Failed to load DashboardPage:", err);
      return { default: () => <div>Failed to load Dashboard</div> };
    })
);

const DailyPage = lazy(() =>
  import("./pages/DailyPage")
    .then((module) => ({ default: module.DailyPage }))
    .catch((err) => {
      console.error("Failed to load DailyPage:", err);
      return { default: () => <div>Failed to load the daily session</div> };
    })
);

const StudyModulesPage = lazy(() =>
  import("./pages/StudyModulesPage")
    .then((module) => ({ default: module.StudyModulesPage }))
    .catch((err) => {
      console.error("Failed to load StudyModulesPage:", err);
      return { default: () => <div>Failed to load Study Modules</div> };
    })
);

const FlashcardsPage = lazy(() =>
  import("./pages/FlashcardsPage")
    .then((module) => ({ default: module.FlashcardsPage }))
    .catch((err) => {
      console.error("Failed to load FlashcardsPage:", err);
      return { default: () => <div>Failed to load Flashcards</div> };
    })
);

const QuizzesPage = lazy(() =>
  import("./pages/QuizzesPage")
    .then((module) => ({ default: module.QuizzesPage }))
    .catch((err) => {
      console.error("Failed to load QuizzesPage:", err);
      return { default: () => <div>Failed to load Quizzes</div> };
    })
);

const KnowledgeTrackerPage = lazy(() =>
  import("./pages/KnowledgeTrackerPage")
    .then((module) => ({ default: module.KnowledgeTrackerPage }))
    .catch((err) => {
      console.error("Failed to load KnowledgeTrackerPage:", err);
      return { default: () => <div>Failed to load Knowledge Tracker</div> };
    })
);

// Error Boundary Component
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: {
    children: React.ReactNode;
    fallback?: React.ReactNode;
  }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex h-screen w-full items-center justify-center bg-default-background">
            <div className="flex flex-col items-center gap-4">
              <div className="text-lg font-semibold text-red-600">
                Something went wrong
              </div>
              <button
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Try again
              </button>
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}

function AppContent() {
  const { currentPage, navigate } = useNavigation("home");
  // Memoize the fallback component
  const fallback = useMemo(
    () => (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading page...
          </span>
        </div>
      </div>
    ),
    []
  );

  // Memoize the page rendering function
  const renderCurrentPage = useCallback(() => {
    switch (currentPage) {
      case "home":
        return (
          <HomePage currentPage={currentPage} onNavigate={navigate} />
        );
      case "study":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <StudyPage
                currentPage={currentPage}
                onNavigate={navigate}
              />
            </Suspense>
          </ErrorBoundary>
        );
      case "daily":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <DailyPage currentPage={currentPage} onNavigate={navigate} />
            </Suspense>
          </ErrorBoundary>
        );
      case "dashboard":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <DashboardPage
                currentPage={currentPage}
                onNavigate={navigate}
              />
            </Suspense>
          </ErrorBoundary>
        );
      case "study-modules":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <StudyModulesPage
                currentPage={currentPage}
                onNavigate={navigate}
              />
            </Suspense>
          </ErrorBoundary>
        );
      case "flashcards":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <FlashcardsPage />
            </Suspense>
          </ErrorBoundary>
        );
      case "quizzes":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <QuizzesPage />
            </Suspense>
          </ErrorBoundary>
        );
      case "knowledge-tracker":
        return (
          <ErrorBoundary>
            <Suspense fallback={fallback}>
              <KnowledgeTrackerPage
                currentPage={currentPage}
                onNavigate={navigate}
              />
            </Suspense>
          </ErrorBoundary>
        );
      default:
        return (
          <HomePage currentPage={currentPage} onNavigate={navigate} />
        );
    }
  }, [currentPage, navigate, fallback]);

  // Homepage uses DefaultPageLayout directly, other pages use AppLayout
  if (currentPage === "home") return renderCurrentPage();

  return (
    <AppLayout currentPage={currentPage} onNavigate={navigate}>
      {renderCurrentPage()}
    </AppLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;
