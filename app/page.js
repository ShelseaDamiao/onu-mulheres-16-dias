import Boot from './Boot';
import { MARKUP } from './markup';

export default function Page() {
  return (<><div dangerouslySetInnerHTML={{ __html: MARKUP }} /><Boot /></>);
}
