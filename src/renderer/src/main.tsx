import './fontFiles';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { ChatScreen } from './ChatScreen';
import { LookScreen } from './LookScreen';
import { MenuScreen } from './MenuScreen';
import { MessageScreen } from './MessageScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

// These lie over the other pages, which show around them.
if (location.hash === '#menu' || location.hash === '#look') document.documentElement.classList.add('see-through');

createRoot(document.getElementById('root')!).render(location.hash === '#settings' ? <SettingsScreen /> : location.hash === '#chat' ? <ChatScreen /> : location.hash === '#menu' ? <MenuScreen /> : location.hash === '#look' ? <LookScreen /> : location.hash === '#message' ? <MessageScreen /> : <StartScreen />);
