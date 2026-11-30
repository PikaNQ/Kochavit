import {createRoot} from 'react-dom/client';
import '../../public/style.css';
import '../../public/design.css';
import '../../public/polish.css';
import {Button,Card,ProgressBar,StarAmount} from './components';
function Gallery() {
  return <><h1>גלריית הרכיבים של כוכבית</h1><section><h2>פעולות</h2><div className="quick"><Button>עריכה</Button><Button kind="confirm">אישור</Button><Button kind="caution">הסרה</Button><Button disabled>אזל מהמלאי</Button></div></section><section><h2>כרטיס יעד</h2><Card><StarAmount value={20}/><ProgressBar value={20} max={50} label="20 מתוך 50 כוכבים"/></Card></section></>;
}
const root=document.getElementById('root');
if(root) createRoot(root).render(<Gallery/>);
