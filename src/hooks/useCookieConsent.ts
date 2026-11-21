'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ConsentRecord,
  ConsentCategories,
  DEFAULT_CONSENT,
  CONSENT_VERSION,
  CONSENT_STORAGE_KEY,
} from '@/lib/cookie-config';
import { parseStoredConsent } from '@/lib/cookie-consent-storage';

function readFromStorage(): ConsentRecord {
  try {
    return parseStoredConsent(localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return DEFAULT_CONSENT;
  }
}

function writeToStorage(record: ConsentRecord): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Unavailable in private browsing or when storage quota is exceeded
  }
}

function buildRecord(categories: Omit<ConsentCategories, 'required'>): ConsentRecord {
  return {
    hasDecided: true,
    categories: { required: true, ...categories },
    savedAt: Date.now(),
    version: CONSENT_VERSION,
  };
}

export function useCookieConsent() {
  const [isMounted, setIsMounted] = useState(false);
  const [consentRecord, setConsentRecord] = useState<ConsentRecord>(DEFAULT_CONSENT);

  useEffect(() => {
    setConsentRecord(readFromStorage());
    setIsMounted(true);
  }, []);

  // Keep every open tab in sync: a choice made (or withdrawn) in one tab must take effect in the
  // others, otherwise a tab could keep tracking after the visitor revoked consent elsewhere.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== CONSENT_STORAGE_KEY) return;
      setConsentRecord(readFromStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const commit = useCallback((record: ConsentRecord) => {
    writeToStorage(record);
    setConsentRecord(record);
  }, []);

  const acceptAll = useCallback(() => {
    commit(buildRecord({ functional: true, analytics: true, marketing: true }));
  }, [commit]);

  const rejectOptional = useCallback(() => {
    commit(buildRecord({ functional: false, analytics: false, marketing: false }));
  }, [commit]);

  const savePreferences = useCallback(
    (categories: Omit<ConsentCategories, 'required'>) => {
      commit(buildRecord(categories));
    },
    [commit],
  );

  return { isMounted, consentRecord, acceptAll, rejectOptional, savePreferences };
}
