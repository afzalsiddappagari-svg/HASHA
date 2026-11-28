import * as XLSX from 'xlsx';
import { Platform } from 'react-native';
import { AshaWorker, VisitRecord } from '../store/useHashaStore';

export interface ExportResult {
  success: boolean;
  filename: string;
  error?: string;
}

/**
 * Generates and downloads or shares a standardized Government Excel (.xlsx) register
 */
export async function exportGovtExcelRegister(
  worker: AshaWorker | null,
  visits: VisitRecord[]
): Promise<ExportResult> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const cleanWorkerName = (worker?.name || 'Padma_Rani').replace(/\s+/g, '_');
    const filename = `HASHA_${cleanWorkerName}_${today}.xlsx`;

    const workerName = worker?.name || 'Padma Rani';
    const ashaId = worker?.ashaId || 'ASHA-1042';
    const ward = worker?.ward || 'Ward 4';
    const phc = worker?.phc || 'Rural PHC';

    // Build structured data array with official Government NHM headers
    const rows: (string | number)[][] = [
      ['GOVERNMENT OF INDIA - NATIONAL HEALTH MISSION (NHM)'],
      ['COMMUNITY HEALTH REGISTER - ASHA DAILY FIELD WORKBOOK'],
      [
        `ASHA Worker: ${workerName}`,
        `Worker ID: ${ashaId}`,
        `Ward/Village: ${ward}`,
        `PHC Centre: ${phc}`,
        `Generated: ${today}`,
      ],
      [], // Empty row separator
      [
        'S.No',
        'Visit Date',
        'House No',
        'Patient Name',
        'Age',
        'Category',
        'Clinical Notes / Symptoms (Govt English)',
        'Action / Referral Taken',
        'Risk Priority',
      ],
    ];

    // Append rows
    visits.forEach((v, index) => {
      rows.push([
        index + 1,
        v.date || today,
        v.houseNo || '—',
        v.patientName || 'Beneficiary',
        v.age || '—',
        v.category || 'General / Other',
        v.symptoms || '—',
        v.action || '—',
        v.priority || 'Routine',
      ]);
    });

    // Create workbook & worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(rows);

    // Set column widths for optimal reading in Microsoft Excel / LibreOffice
    worksheet['!cols'] = [
      { wch: 6 },  // S.No
      { wch: 12 }, // Visit Date
      { wch: 14 }, // House No
      { wch: 22 }, // Patient Name
      { wch: 8 },  // Age
      { wch: 18 }, // Category
      { wch: 45 }, // Clinical Notes / Symptoms
      { wch: 40 }, // Action / Referral
      { wch: 14 }, // Risk Priority
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'ASHA_Register');

    // Handle Web vs Native (Android/iOS)
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'binary' });
        
        function s2ab(s: string) {
          const buf = new ArrayBuffer(s.length);
          const view = new Uint8Array(buf);
          for (let i = 0; i < s.length; i++) {
            view[i] = s.charCodeAt(i) & 0xff;
          }
          return buf;
        }

        const blob = new Blob([s2ab(wbout)], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });

        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        window.URL.revokeObjectURL(url);

        return { success: true, filename };
      }
    } else {
      // Native (Android / iOS) via expo-file-system and expo-sharing
      const FileSystem = require('expo-file-system');
      const Sharing = require('expo-sharing');

      const base64 = XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' });
      const uri = `${FileSystem.cacheDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(uri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Export ASHA Govt Register (.xlsx)',
          UTI: 'com.microsoft.excel.xlsx',
        });
      }

      return { success: true, filename };
    }

    return { success: true, filename };
  } catch (error: any) {
    console.error('Export error:', error);
    return {
      success: false,
      filename: '',
      error: error?.message || 'Failed to generate Excel file',
    };
  }
}
