import './fontFiles';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { ChatScreen } from './ChatScreen';
import { MenuScreen } from './MenuScreen';
import { MessageScreen } from './MessageScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

// The menu lies over the other pages, which show around it.
if (location.hash === '#menu') document.documentElement.classList.add('see-through');

createRoot(document.getElementById('root')!).render(location.hash === '#settings' ? <SettingsScreen /> : location.hash === '#chat' ? <ChatScreen /> : location.hash === '#menu' ? <MenuScreen /> : location.hash === '#message' ? <MessageScreen /> : <StartScreen />);
