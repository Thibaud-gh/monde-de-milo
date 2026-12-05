import ReactDOM from 'react-dom/client';
import '@fontsource/delius/latin-400.css';
import '@fontsource-variable/nunito';
import './styles.css';
import './garden-gait.css';
import App from './App';
import { initializeStore } from './lib/store';
import { initializeCloud } from './lib/cloud';
import { preloadAllAudio } from './lib/audio';
await initializeStore();
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
void initializeCloud();
// Load every voice clip into memory once the first screen is drawn.
setTimeout(preloadAllAudio, 1500);
