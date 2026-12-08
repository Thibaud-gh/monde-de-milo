import ReactDOM from 'react-dom/client';
import '@fontsource/delius/latin-400.css';
import '@fontsource-variable/nunito';
import './styles.css';
import './garden-gait.css';
import App from './App';
import { initializeStore } from './lib/store';
import { initializeCloud } from './lib/cloud';
import { homeScreenApp } from './lib/platform';
await initializeStore();
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
void initializeCloud();
// The home-screen web app keeps its files on the iPad, so it opens and speaks without
// waiting for the network (public/sw.js). A browser tab stays as it was.
if (import.meta.env.PROD && homeScreenApp && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
