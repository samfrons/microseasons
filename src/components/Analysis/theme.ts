import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import { BLUEPRINT, MONO_FONT } from '@/lib/twin/blueprint';
import type { ChartTheme } from './charts';

/** The observatory's white page. */
export const OBS_CHART: ChartTheme = { ink: INK, text2: INK_2, line: LINE, soft: '#dcdcd8', accent: ACID, onAccent: '#000', font: FONT_MONO };

/** The twin's Prussian-blue plate. */
export const PLATE_CHART: ChartTheme = { ink: BLUEPRINT.hi, text2: BLUEPRINT.muted, line: 'rgba(226,240,248,.16)', soft: 'rgba(169,198,216,.28)', accent: 'rgba(246,169,127,.45)', onAccent: BLUEPRINT.hi, font: MONO_FONT };
