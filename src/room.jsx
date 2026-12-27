import { createRoot, hydrateRoot } from 'react-dom/client';
import RoomPage from './components/room/RoomPage';
import { pageFor } from './data/pages';
import { startTracking } from './lib/track';
import './lib/place'; // counts as arriving: no splash on the way to the home page
import './App.css';

startTracking();

const root = document.getElementById('root');
const app = <RoomPage page={pageFor(window.location.pathname)} />;

// The built page arrives already written; the dev server sends it empty
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
