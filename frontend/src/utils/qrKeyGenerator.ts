import { useState, useEffect, useCallback } from 'react';

interface QRKeyData {
  keyId: string;
  roomId: number;
  roomNumber: string;
  guestId: number;
  checkIn: Date;
  checkOut: Date;
  generatedAt: Date;
}

interface QRKeyStatus {
  isValid: boolean;
  isExpired: boolean;
  expiresAt: Date;
  remainingTime: number;
}

export function useQRKey(bookingData: {
  roomId: number;
  roomNumber: string;
  guestId: number;
  checkIn: Date;
  checkOut: Date;
}) {
  const [qrData, setQrData] = useState<QRKeyData | null>(null);
  const [status, setStatus] = useState<QRKeyStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const generateKey = useCallback(() => {
    setLoading(true);

    const keyId = `SH${Date.now()}${Math.random().toString(36).substring(2, 8)}`.toUpperCase();

    const newQRData: QRKeyData = {
      keyId,
      roomId: bookingData.roomId,
      roomNumber: bookingData.roomNumber,
      guestId: bookingData.guestId,
      checkIn: bookingData.checkIn,
      checkOut: bookingData.checkOut,
      generatedAt: new Date()
    };

    setQrData(newQRData);

    setTimeout(() => setLoading(false), 500);
  }, [bookingData]);

  useEffect(() => {
    if (!qrData) return;

    const checkStatus = () => {
      const now = new Date();
      const checkOut = new Date(qrData.checkOut);
      checkOut.setHours(12, 0, 0, 0);

      const isExpired = now > checkOut;
      const remainingTime = Math.max(0, checkOut.getTime() - now.getTime());

      setStatus({
        isValid: !isExpired,
        isExpired,
        expiresAt: checkOut,
        remainingTime
      });
    };

    checkStatus();
    const interval = setInterval(checkStatus, 1000);

    return () => clearInterval(interval);
  }, [qrData]);

  useEffect(() => {
    generateKey();
  }, [generateKey]);

  const getQRValue = useCallback(() => {
    if (!qrData) return '';

    const payload = {
      k: qrData.keyId,
      r: qrData.roomNumber,
      g: qrData.guestId,
      c: qrData.checkIn.toISOString(),
      o: qrData.checkOut.toISOString(),
      t: qrData.generatedAt.getTime()
    };

    return JSON.stringify(payload);
  }, [qrData]);

  const formatRemainingTime = useCallback((ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}д ${hours % 24}ч`;
    }

    return `${hours}ч ${minutes}м`;
  }, []);

  return {
    qrData,
    status,
    loading,
    getQRValue,
    generateKey,
    formatRemainingTime
  };
}
