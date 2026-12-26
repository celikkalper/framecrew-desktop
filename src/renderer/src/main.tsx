import '@fontsource-variable/onest';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { ChatScreen } from './ChatScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

createRoot(document.getElementById('root')!).render(location.hash === '#settings' ? <SettingsScreen /> : location.hash === '#chat' ? <ChatScreen /> : <StartScreen />);
