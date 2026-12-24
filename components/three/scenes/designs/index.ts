import { bento } from './bento';
import { broadsheet } from './broadsheet';
import { dusk } from './dusk';
import type { Design } from './kit';
import { midnight } from './midnight';
import { pop } from './pop';
import { swiss } from './swiss';
import { terminal } from './terminal';

/** The looks the page goes through, in order. The first one is this site's own. */
export const designs: Design[] = [midnight, swiss, broadsheet, dusk, pop, terminal, bento];
