import '@fontsource-variable/onest';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

// Day and night follow the clock, as in the office.
const hour = new Date().getHours();
document.documentElement.dataset.time = hour >= 7 && hour < 19 ? 'day' : 'night';
createRoot(document.getElementById('root')!).render(location.hash === '#settings' ? <SettingsScreen /> : <StartScreen />);
