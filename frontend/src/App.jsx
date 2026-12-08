import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { SessionProvider } from "./context/SessionContext";
import { useDataSource } from "./context/DataSourceContext";
import Navbar from "./components/Navbar";
import Home from "./Pages/Home";
import Login from "./Pages/Login";
import Register from "./Pages/Register";
import Account from "./Pages/Account";
import CricketAnalyzer from "./Pages/CricketAnalyzer";
import PredictionPage from "./Pages/PredictionPage";

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}

function NotFound() {
  return (
    <main className="brushed flex min-h-screen flex-col items-start justify-center px-6 pt-24 sm:px-10">
      <div className="mx-auto w-full max-w-7xl">
        <p className="kicker">Error 404</p>
        <h1 className="mt-3 font-display text-[7rem] font-black uppercase leading-[0.85] sm:text-[12rem]">
          Out of <span className="text-crimson">play</span>
        </h1>
        <p className="mt-5 max-w-md text-chrome-600">
          That page doesn't exist. Head back and try again.
        </p>
        <Link to="/" className="btn btn-crimson mt-8">
          Back to home
        </Link>
      </div>
    </main>
  );
}

function Footer() {
  return (
    <footer className="border-t-[3px] border-crimson bg-obsidian px-6 py-10 sm:px-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="block h-6 w-6 bg-crimson"
            style={{
              clipPath: "polygon(0 0, 100% 0, 100% 68%, 68% 100%, 0 100%)",
            }}
          />
          <span className="font-display text-2xl font-black uppercase tracking-wider text-white">
            Cricket
          </span>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-chrome-400">
          Forecasts are statistical estimates, not guarantees. Player photos
          from TheSportsDB and Wikipedia where available.
        </p>
      </div>
    </footer>
  );
}

function App() {
  const { source } = useDataSource();
  return (
    <SessionProvider>
      <Router>
        <ScrollToTop />
        <Navbar />
        <Routes key={source}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/account" element={<Account />} />
          <Route path="/compare" element={<CricketAnalyzer />} />
          <Route path="/predict" element={<PredictionPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Footer />
      </Router>
    </SessionProvider>
  );
}

export default App;
