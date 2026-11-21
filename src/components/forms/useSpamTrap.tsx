'use client';

import { useState } from 'react';
import { HONEYPOT_FIELD, TIMING_FIELD } from '@/lib/spam-guard';

/**
 * Anti-spam fields for the public forms (server side: src/lib/spam-guard.ts).
 *
 *   const { trap, fields } = useSpamTrap();
 *   ...
 *   <form>{trap} ...</form>
 *   body: JSON.stringify({ ...data, ...fields() })
 *
 * `trap` is a honeypot input humans never see or reach (hidden off-screen, not focusable,
 * ignored by screen readers). `fields()` returns the honeypot value and the time the form was
 * rendered, which the server uses to reject instant submissions.
 */
export function useSpamTrap() {
  const [startedAt] = useState(() => Date.now());
  const [honeypot, setHoneypot] = useState('');

  const trap = (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}
    >
      <label>
        Web sitesi (boş bırakın)
        <input
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
        />
      </label>
    </div>
  );

  const fields = () => ({ [HONEYPOT_FIELD]: honeypot, [TIMING_FIELD]: startedAt });

  return { trap, fields };
}
