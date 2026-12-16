// Establish the legacy application's shared global namespace.
window.App = window.App || {};

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import html2pdf from 'html2pdf.js';

const isNative = Capacitor.isNativePlatform();

async function shareTextFile(filename, contents, mimeType = 'application/json') {
  if (!isNative) throw new Error('Native file sharing is available only in the Android app.');
  const saved = await Filesystem.writeFile({
    path: filename,
    data: contents,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true
  });
  await Share.share({
    title: filename,
    text: 'Billion Ledger backup',
    files: [saved.uri],
    dialogTitle: 'Export backup'
  });
  return saved.uri;
}

async function sharePdf(element, filename) {
  if (!isNative) throw new Error('Native PDF sharing is available only in the Android app.');
  const dataUri = await html2pdf().set({
    margin: [8, 8, 8, 8],
    image: { type: 'jpeg', quality: 0.97 },
    html2canvas: { scale: 2, useCORS: false, backgroundColor: '#ffffff', logging: false },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'] }
  }).from(element).outputPdf('datauristring');

  const base64 = String(dataUri).substring(String(dataUri).indexOf(',') + 1);
  const saved = await Filesystem.writeFile({
    path: filename,
    data: base64,
    directory: Directory.Cache,
    recursive: true
  });
  await Share.share({
    title: 'Billion Ledger Customer Statement',
    text: 'Customer account statement',
    files: [saved.uri],
    dialogTitle: 'Share customer statement PDF'
  });
  return saved.uri;
}

window.NativeBridge = {
  isNative,
  shareTextFile,
  sharePdf
};
