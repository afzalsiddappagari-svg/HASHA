// Government-Ready SheetJS Excel Exporter for HASHA
// Exports HASHA_<UniqueID>_<SelectedDate>.xlsx matching official NHM format

import * as XLSX from 'xlsx';
import { Platform } from 'react-native';
import { PatientRecord } from '../store/useHashaStore';

export interface ExcelExportOptions {
  uniqueId: string;
  helperName: string;
  selectedDate: string;
  records: PatientRecord[];
}

export const exportGovtExcelRegister = exportRecordsToExcel;

export async function exportRecordsToExcel({
  uniqueId,
  helperName,
  selectedDate,
  records,
}: ExcelExportOptions): Promise<{ success: boolean; filename: string }> {
  const filename = `HASHA_${uniqueId.replace(/[^A-Za-z0-9_-]/g, '')}_${selectedDate}.xlsx`;

  // Build Sheet Rows
  const sheetData: any[][] = [
    ['NATIONAL HEALTH MISSION (NHM) • ASHA DAILY FIELD REGISTER'],
    [`ASHA Helper Name: ${helperName} | ASHA Helper ID: ${uniqueId} | Date: ${selectedDate}`],
    [],
    ['#', 'Date', 'Patient Name', 'Mobile Number', 'Age', 'Symptoms (English)', 'Action / Referral', 'Priority'],
  ];

  records.forEach((rec, idx) => {
    sheetData.push([
      idx + 1,
      rec.date,
      rec.patientName,
      rec.mobileNumber || '—',
      rec.age,
      rec.symptoms,
      rec.action,
      rec.priority,
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Set column widths
  ws['!cols'] = [
    { wch: 6 },  // #
    { wch: 12 }, // Date
    { wch: 20 }, // Patient Name
    { wch: 16 }, // Mobile Number
    { wch: 8 },  // Age
    { wch: 42 }, // Symptoms
    { wch: 42 }, // Action
    { wch: 14 }, // Priority
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Records_${selectedDate}`);

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    // Web: Direct browser file download
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    return { success: true, filename };
  }

  // Native Mobile (Android/iOS via expo-file-system and expo-sharing)
  try {
    const FileSystem = require('expo-file-system');
    const Sharing = require('expo-sharing');
    const base64Data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, base64Data, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: `Export ${filename}`,
        UTI: 'com.microsoft.excel.xlsx',
      });
    }
    return { success: true, filename };
  } catch (err) {
    console.warn('Native Excel export error:', err);
    return { success: false, filename };
  }
}
