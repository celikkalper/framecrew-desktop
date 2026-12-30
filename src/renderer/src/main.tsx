import './fontFiles';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { ChatScreen } from './ChatScreen';
import { MessageScreen } from './MessageScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

createRoot(document.getElementById('root')!).render(location.hash === '#settings' ? <SettingsScreen /> : location.hash === '#chat' ? <ChatScreen /> : location.hash === '#message' ? <MessageScreen /> : <StartScreen />);
