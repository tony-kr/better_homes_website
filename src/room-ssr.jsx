import { renderToString } from 'react-dom/server';
import RoomPage from './components/room/RoomPage';

export const render = (page) => renderToString(<RoomPage page={page} />);
