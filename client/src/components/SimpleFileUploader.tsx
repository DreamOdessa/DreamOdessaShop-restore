import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, X, Check } from "lucide-react";

interface SimpleFileUploaderProps {
  onUploadComplete: (url: string) => void;
  buttonClassName?: string;
  children: React.ReactNode;
}

export function SimpleFileUploader({ onUploadComplete, buttonClassName, children }: SimpleFileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Проверяем тип файла
    if (!file.type.startsWith('image/')) {
      alert('Пожалуйста, выберите изображение');
      return;
    }

    // Проверяем размер файла (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Размер файла не должен превышать 5MB');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // Получаем URL для загрузки
      const response = await fetch('/api/objects/upload', { method: 'POST' });
      const data = await response.json();

      // Загружаем файл
      const uploadResponse = await fetch(data.uploadURL, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (uploadResponse.ok) {
        // Преобразуем Google Storage URL в публичный маршрут
        const url = new URL(data.uploadURL);
        const pathParts = url.pathname.split('/');
        const filename = pathParts[pathParts.length - 1];
        const publicUrl = `/public-objects/uploads/${filename}`;
        
        console.log('Upload successful! Public URL:', publicUrl);
        console.log('Calling onUploadComplete with:', publicUrl);
        
        setUploadProgress(100);
        
        // Вызываем callback сразу
        onUploadComplete(publicUrl);
        console.log('onUploadComplete called');
        
        setTimeout(() => {
          setUploading(false);
          setUploadProgress(0);
          // Очищаем input
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }, 1000);
      } else {
        throw new Error('Ошибка загрузки файла');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Ошибка при загрузке файла');
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      <Button
        type="button"
        onClick={handleButtonClick}
        disabled={uploading}
        className={buttonClassName}
      >
        {uploading ? (
          <>
            <Upload className="h-4 w-4 mr-2 animate-spin" />
            Загрузка... {uploadProgress}%
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 mr-2" />
            {children}
          </>
        )}
      </Button>
      
      {uploading && (
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
            style={{ width: `${uploadProgress}%` }}
          ></div>
        </div>
      )}
    </div>
  );
}