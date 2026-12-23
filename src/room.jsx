import { createRoot, hydrateRoot } from 'react-dom/client';
import RoomPage from './components/room/RoomPage';
import { roomPageFor } from './data/roomPages';
import './App.css';

const root = document.getElementById('root');
const app = <RoomPage page={roomPageFor(window.location.pathname)} />;

// The built page arrives already written; the dev server sends it empty
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
