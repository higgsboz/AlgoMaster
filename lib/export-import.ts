import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { db } from './db/client';
import { practiceList, solveHistory, customAlgorithms, settings } from './db/schema';

interface ExportData {
  version: 1;
  exported_at: string;
  practice_list: unknown[];
  solve_history: unknown[];
  custom_algorithms: unknown[];
  settings: unknown[];
}

export async function exportData(): Promise<void> {
  const payload: ExportData = {
    version: 1,
    exported_at: new Date().toISOString(),
    practice_list: db.select().from(practiceList).all(),
    solve_history: db.select().from(solveHistory).all(),
    custom_algorithms: db.select().from(customAlgorithms).all(),
    settings: db.select().from(settings).all(),
  };

  const json = JSON.stringify(payload, null, 2);
  const uri = FileSystem.cacheDirectory + 'algomaster-backup.json';
  await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export AlgoMaster data' });
  }
}

export async function importData(): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return { success: false, error: 'Cancelled' };
    }

    const uri = result.assets[0].uri;
    const json = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
    const data = JSON.parse(json) as ExportData;

    if (data.version !== 1) {
      return { success: false, error: 'Unsupported backup format version.' };
    }

    // Validate required keys
    const required: (keyof ExportData)[] = ['practice_list', 'solve_history', 'custom_algorithms', 'settings'];
    for (const key of required) {
      if (!Array.isArray(data[key])) {
        return { success: false, error: `Missing or invalid field: ${key}` };
      }
    }

    // Truncate all tables then re-insert
    db.delete(practiceList).run();
    db.delete(solveHistory).run();
    db.delete(customAlgorithms).run();
    db.delete(settings).run();

    if (data.practice_list.length)    db.insert(practiceList).values(data.practice_list as never).run();
    if (data.solve_history.length)     db.insert(solveHistory).values(data.solve_history as never).run();
    if (data.custom_algorithms.length) db.insert(customAlgorithms).values(data.custom_algorithms as never).run();
    if (data.settings.length)          db.insert(settings).values(data.settings as never).run();

    return { success: true };
  } catch (e: unknown) {
    return { success: false, error: String(e) };
  }
}
