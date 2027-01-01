import { describe, expect, it } from 'vitest';
import { flagReasons } from '../../components/Attendance/FlaggedCheckIns';

describe('flagReasons', () => {
  it('explains the flags a lecturer can act on and hides the noise', () => {
    expect(flagReasons(['Low accuracy (61.0m)', 'Could not verify IP city', 'Motion data unavailable'])).toEqual([
      'The phone was not sure where it was. Common inside thick walls.',
    ]);
    expect(flagReasons(['Same phone used by another student'])[0]).toMatch(/another student/i);
    expect(flagReasons(['Saved offline at 10:05, sent 12:40'])[0]).toMatch(/^Saved offline at 10:05/);
  });

  it('always gives a reason', () => {
    expect(flagReasons([])).toHaveLength(1);
    expect(flagReasons(['Motion data unavailable'])).toHaveLength(1);
  });
});
