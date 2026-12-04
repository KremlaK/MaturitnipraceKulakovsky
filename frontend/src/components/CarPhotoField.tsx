import { useState, type ChangeEvent } from 'react';
import { uploadFile } from '../api/upload';
import { getErrorMessage } from '../api/axios';

interface Props {
  url: string | null;
  onChange: (url: string | null) => void;
}

// Nahrání fotky auta (JPEG, PNG, WEBP do 10 MB) s náhledem
export default function CarPhotoField({ url, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const result = await uploadFile(file);
      onChange(result.url);
    } catch (err) {
      setError(getErrorMessage(err, 'Fotku se nepodařilo nahrát.'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <label className="block text-sm font-bold mb-1">Fotka auta (nepovinné)</label>
      {url && (
        <div className="mb-2">
          <img src={url} alt="Náhled fotky auta" className="w-full h-40 object-cover border border-panel-border" />
          <button type="button" onClick={() => onChange(null)} className="mt-1 text-sm text-warning-red underline">Odebrat fotku</button>
        </div>
      )}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} disabled={uploading} className="text-sm" />
      {uploading && <p className="text-sm text-ink-muted mt-1">Nahrávám...</p>}
      {error && <p className="text-sm text-warning-red mt-1">{error}</p>}
    </div>
  );
}
