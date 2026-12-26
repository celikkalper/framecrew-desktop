import '@fontsource-variable/onest';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

createRoot(document.getElementById('root')!).render(location.hash === '#settings' ? <SettingsScreen /> : <StartScreen />);
