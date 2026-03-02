import { useEffect, useState, useCallback } from 'react';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { settings } from '@/lib/db/schema';

type SettingKey =
  | 'randomization_mode'
  | 'show_solution_default'
  | 'inspection_time_seconds'
  | 'haptic_feedback'
  | 'onboarding_complete';

const DEFAULTS: Record<SettingKey, string> = {
  randomization_mode: 'weighted',
  show_solution_default: 'true',
  inspection_time_seconds: '15',
  haptic_feedback: 'true',
  onboarding_complete: 'false',
};

type SettingsMap = Record<SettingKey, string>;

export function useSettings() {
  const [settingsMap, setSettingsMap] = useState<SettingsMap>({ ...DEFAULTS });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const rows = db.select().from(settings).all();
    const merged: SettingsMap = { ...DEFAULTS };
    for (const row of rows) {
      if (row.key in merged) {
        (merged as Record<string, string>)[row.key] = row.value;
      }
    }
    setSettingsMap(merged);
    setLoading(false);
  }, []);

  const getSetting = useCallback((key: SettingKey): string => {
    return settingsMap[key] ?? DEFAULTS[key];
  }, [settingsMap]);

  const setSetting = useCallback((key: SettingKey, value: string) => {
    db.insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
      .run();
    setSettingsMap(prev => ({ ...prev, [key]: value }));
  }, []);

  return { getSetting, setSetting, loading };
}
